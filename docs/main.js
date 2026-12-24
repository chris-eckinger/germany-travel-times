// The page: places, switches, dayparts, search, and the wiring between the map, the calculations and the colours.
import { LEAST_SAVING, framedSentence, savingForAll, savingSentence, tilesQuickerForAll } from "./quicker.js?v=e08dcb65c4";
import { FAIRNESS_BORDERS, FAIRNESS_CHOICES, FAIRNESS_COLOURS, FAIRNESS_SENTENCES, NO_FAIRNESS, averageOf, fairnessNumbersOf, fairnessOf, fairToAllOf } from "./fairness.js?v=e08dcb65c4";
import { settings, KINDS_OF_DAY, DIRECTIONS, TICKET_MODES, TRIALS, ACROSS_PLACES } from "./settings.js?v=e08dcb65c4";
import { createPlaceTimes } from "./several.js?v=e08dcb65c4";
import { compareNumbersOf, COMPARE_BORDERS, COMPARE_BUTTON, COMPARE_BUTTON_AGAIN, COMPARE_END, compareSentence, COMPARE_COLOURS } from "./compare.js?v=e08dcb65c4";
import { DOWNLOAD_FAILED, downloadJson, downloadReadyMade, fetchDataFile, loadManifest, onTrickling, removeOutdatedDataFiles } from "./data.js?v=e08dcb65c4";
import { loadCountryIndex, takeOutExpired, countryFilesOf, countryAt, loadOutlinesAt, describeCountries, loadCanonicalStations, partOfTile, tileRangesApart, countriesApart, withCountriesBetween, withoutCountry, expectedMegabytes, setThatFailed } from "./countries.js?v=e08dcb65c4";
import { readCountryChoice, keepCountryChoice, forgetCountryChoice, agreedMegabytes, keepAgreedMegabytes, keepForNextStart, markCountriesBusy } from "./countrychoice.js?v=e08dcb65c4";
import { loadTiles, addCountryTiles, refineCountryTiles, parentIdentifier, tileAt, tileAtAsInMixedSet, outlineOf, cornersOf, parentCornersOf, tilesInBox, tileHeights, tileIdentifierText, tileOfIdentifierText } from "./tiles.js?v=e08dcb65c4";
import { hourShares, minutesOfTile, createAccumulator, colourOf, colourNumbersOf, COLOUR_LIST as ALL_COLOURS, FIELD_ENDS, COLOUR_RANGES, minutesText, NO_CONNECTION_COLOUR } from "./combine.js?v=e08dcb65c4";
import { asLargeTiles, smallTilesOf } from "./refine.js?v=e08dcb65c4";
import { createCalculations, isPhoneDevice, prepareEngine, resultKey, resultSuffix } from "./calculations.js?v=e08dcb65c4";
import { openResultStore, dataVersionOf, shortHash, listKeyOf } from "./storage.js?v=e08dcb65c4";
import { decodeSums } from "./compact.js?v=e08dcb65c4";
import { decodeListFile, isListFile } from "./listfile.js?v=e08dcb65c4";
import { createMapView, CREDITS, GERMAN_CREDITS } from "./mapview.js?v=e08dcb65c4";
import { createHexagonLayer } from "./hexagonlayer.js?v=e08dcb65c4";
import { search, loadStations } from "./search.js?v=e08dcb65c4";
import { KNOWN_GAPS, TICKET_COUNTRIES, ISLANDS_WITHOUT_WAY } from "./coverage.js?v=e08dcb65c4";

const element = (identifier) => document.getElementById(identifier);
const DEFAULT_DAYPARTS = [
  { name: "Morning", hours: [6, 7, 8, 9], weight: 2 }, { name: "Day", hours: [10, 11, 12, 13, 14, 15], weight: 1 },
  { name: "Evening", hours: [16, 17, 18, 19], weight: 2 }, { name: "Night", hours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5], weight: 0 },
];                                   // the night has weight 0: "Overall" leaves it out until the visitor gives it a weight
// The parts of the day as they were until 23 December 2026, with the night counted. Whoever never changed them gets those of today.
const EARLIER_DAYPARTS = DEFAULT_DAYPARTS.map((daypart) => (daypart.name === "Night" ? Object.assign({}, daypart, { weight: 1 }) : daypart));
const sameDayparts = (one, other) => one.length === other.length && one.every((daypart, index) => daypart.name === other[index].name && daypart.weight === other[index].weight && [...daypart.hours].sort().join() === [...other[index].hours].sort().join());
const state = { places: [], direction: "from", kindOfDay: "weekday", ticketMode: "all", filterMinutes: 0, prepareViews: null, dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1, selection: null, ownLists: [], awayPlaces: [] };   // awayPlaces: kept places in a country that is not switched on, as they were kept
let manifest = null, tiles = null, stations = null, calculations = null, mapView = null;
let tileValues = null, tilesWithoutConnection = 0, smallestValue = Infinity, largestValue = -Infinity, colouredTiles = null, countedJobs = [], shares = null, drawn = null;
let loadingText = "Loading…", loadingShare = null, backgroundAvailable = true, finderNoteTimer = null;
let store = null, sumKept = "", sumTimer = null, batchTotal = 0;
let foregroundComplete = false;
let accumulator = null, combining = false, changedWhileCombining = false, combiningText = "", prestoredLists = [], heldBack = false;
// The other countries: what the site offers (null: nothing, or not known yet), those in use this visit (countries.js: describeCountries), and the station numbers.
let countryIndex = null, countries = null, canonicalStations = null, countriesClosed = [], countriesSwitchedOff = false;
const LONG_RUN_MARK = settings.storageKey + "-long-run";

// ---------------------------------------------------------------------------------------------------------------------
// What the visitor has set, kept in this browser only.

function persist() {
  try {
    localStorage.setItem(settings.storageKey, JSON.stringify({ places: state.places.map(keptPlace).concat(state.awayPlaces),
      direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode, filterMinutes: state.filterMinutes, prepareViews: state.prepareViews, dayparts: state.dayparts, nightApart: true, activeDaypart: state.activeDaypart, lists: tiles ? state.ownLists.map((list) => ({ name: list.name, places: list.isAway ? list.places : list.places.map(keptPlace) })) : state.ownLists }));
  } catch (error) { /* storage is switched off: the page works, it only forgets */ }
  followAddress(); dropPictureOfOtherView(); keepPictureSoon();
}
// A place as it is kept in the browser: the id of the coarse tile around it, its name, its weight and its point (the
// middle of its tile). Both tile sets read this: the coarse set takes the id, the mixed set the tile at the point.
// What visitors kept before the fine tiles came has no point; the middle of the coarse tile then stands for it,
// which is the middle child, the tile with exactly the values the coarse tile had.
const keptPoints = new Map();        // in the coarse set: the points read from the browser, by tile id, so that they are kept as they were
function keptPlace(place) {
  const { identifierText, name, weight } = place;
  const tile = place.tile >= 0 ? place.tile : tileOfIdentifierText(tiles, identifierText);
  if (tile < 0) return { identifierText, name, weight };
  const [high, low] = ((tiles.high[tile] >>> 20) & 0xF) > 8 ? parentIdentifier(tiles.high[tile], tiles.low[tile], 8) : [tiles.high[tile], tiles.low[tile]];
  const coarseText = high.toString(16) + low.toString(16).padStart(8, "0");
  return { identifierText: coarseText, name, weight, point: (tiles.tileSet === "coarse" && keptPoints.get(coarseText)) || [tiles.latitudeE7[tile], tiles.longitudeE7[tile]] };
}
function tileOfKept(kept) {
  const hasPoint = Array.isArray(kept.point) && kept.point.length === 2 && kept.point.every(Number.isFinite);
  if (tiles.tileSet === "coarse") {
    const tile = tileOfIdentifierText(tiles, kept.identifierText);
    if (tile >= 0 && hasPoint) keptPoints.set(kept.identifierText, kept.point);
    return tile;
  }
  if (hasPoint) return tileAt(tiles, kept.point[0] / 1e7, kept.point[1] / 1e7);
  if (typeof kept.identifierText !== "string" || !/^[0-9a-f]{15,16}$/.test(kept.identifierText)) return -1;
  try { const [latitude, longitude] = globalThis.h3.cellToLatLng(kept.identifierText); return tileAt(tiles, latitude, longitude); } catch (error) { return -1; }
}
// The points of all places kept in this browser, of the map and of the visitor's own lists, as [latitude, longitude].
function keptPlacePoints() {
  try {
    const kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null") || {};
    return [kept.places, ...(Array.isArray(kept.lists) ? kept.lists : []).map((list) => list && list.places)].flatMap((places) => (Array.isArray(places) ? places : [])).filter((place) => place && hasKeptPoint(place)).map(({ point }) => [point[0] / 1e7, point[1] / 1e7]);
  } catch (error) { return []; }
}
// The view kept in this browser when it surely has something to calculate, else null: an engine started for nothing would cost
// memory and a download. With several places their sum can be there without the single results, so then nothing at all may be kept.
function viewToCalculate(opened) {
  if (linkInAddress()) return null;
  try {
    const kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null") || {}, places = Array.isArray(kept.places) ? kept.places : [];
    if (!places.length || places.length > settings.placesNamedPerTile || !places.every(hasKeptPoint)) return null;
    const known = (options, key) => (options.some((option) => option.key === key) ? key : options[0].key);
    const view = { direction: known(DIRECTIONS, kept.direction), kindOfDay: known(KINDS_OF_DAY, kept.kindOfDay), ticketMode: known(TICKET_MODES, kept.ticketMode) };
    if (!opened || !opened.usage().count) return view;
    const isKept = ({ point }) => [8, 9].some((resolution) => opened.has(resultKey(Object.assign({ identifierText: globalThis.h3.latLngToCell(point[0] / 1e7, point[1] / 1e7, resolution) }, view), resultSuffix(tileSetOfVisit, countries))));
    return places.length === 1 && !isKept(places[0]) ? view : null;
  } catch (error) { return null; }
}
const hasKeptPoint = (kept) => Array.isArray(kept.point) && kept.point.length === 2 && kept.point.every(Number.isFinite);
function restore() {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null"); } catch (error) { /* nothing kept */ }
  if (!kept) return;
  for (const place of Array.isArray(kept.places) ? kept.places : []) {
    const tile = tileOfKept(place);
    if (tile < 0 && hasKeptPoint(place)) state.awayPlaces.push(place);              // in a country that is not switched on
    if (tile >= 0) state.places.push({ identifierText: tileIdentifierText(tiles, tile), tile, name: String(place.name || "Place").slice(0, 80), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 });
  }
  for (const list of Array.isArray(kept.lists) ? kept.lists : []) {
    // A list with places in a country that is not switched on stays as it was kept; loadList takes what it can.
    if (list.name && Array.isArray(list.places) && list.places.some((place) => tileOfKept(place) < 0 && hasKeptPoint(place))) { state.ownLists.push({ name: String(list.name).slice(0, 60), places: list.places, isAway: true }); continue; }
    const places = (Array.isArray(list.places) ? list.places : []).map((place) => Object.assign({}, place, { tile: tileOfKept(place) })).filter((place) => place.tile >= 0)
      .map((place) => ({ identifierText: tileIdentifierText(tiles, place.tile), name: String(place.name || "Place").slice(0, 80), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 }));
    if (places.length && list.name) state.ownLists.push({ name: String(list.name).slice(0, 60), places });
  }
  if (DIRECTIONS.some((direction) => direction.key === kept.direction)) state.direction = kept.direction;
  if (KINDS_OF_DAY.some((kind) => kind.key === kept.kindOfDay)) state.kindOfDay = kept.kindOfDay;
  if (TICKET_MODES.some((mode) => mode.key === kept.ticketMode)) state.ticketMode = kept.ticketMode;
  if (kept.filterMinutes > 0 && kept.filterMinutes <= 1440) state.filterMinutes = Math.round(kept.filterMinutes);
  if (typeof kept.prepareViews === "boolean") state.prepareViews = kept.prepareViews;
  if (Array.isArray(kept.dayparts) && kept.dayparts.length) {
    const dayparts = kept.dayparts.map((daypart) => ({ name: String(daypart.name || "?").slice(0, 40), weight: Number(daypart.weight) >= 0 ? Number(daypart.weight) : 0,
      hours: [...new Set((Array.isArray(daypart.hours) ? daypart.hours : []).filter((hour) => Number.isInteger(hour) && hour >= 0 && hour < 24))] }));
    state.dayparts = !kept.nightApart && sameDayparts(dayparts, EARLIER_DAYPARTS) ? structuredClone(DEFAULT_DAYPARTS) : dayparts;      // nightApart: kept since the night has weight 0
    if (Number.isInteger(kept.activeDaypart) && kept.activeDaypart >= -1 && kept.activeDaypart < dayparts.length) state.activeDaypart = kept.activeDaypart;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Calculations wanted, values, colours

const kindLabel = (key) => KINDS_OF_DAY.find((kind) => kind.key === key).label;
const arrow = (direction) => (direction === "to" ? "→" : "←");
const ticketText = (ticketMode) => (ticketMode === "deutschlandticket" ? " · D\u2011Ticket only" : "")   // the hyphen that does not break the line;
// A view: one direction, one kind of day and one ticket setting. The one on screen is in state.
const jobOfPlace = (place, view = state) => ({ identifierText: place.identifierText, tile: place.tile, name: place.name, weight: place.weight, direction: view.direction, kindOfDay: view.kindOfDay, ticketMode: view.ticketMode });
const wantedJobs = (view) => (heldBack ? [] : state.places.filter((place) => place.weight > 0).map((place) => jobOfPlace(place, view)));
const viewNameOf = (view) => view.direction + "|" + view.kindOfDay + "|" + view.ticketMode;

// Shows the values of the places that are in the sums: one pass over the hourly sums, no result needed. When neither
// the sums nor the hours that count have changed since the last time, the picture is left as it is.
//
// View first: a calculation under way may have sent the tiles in view ahead (calculations.partials). Those tiles then
// already count the place, with its weight, although it is not in the sums yet; all other tiles show the places that
// are in the sums, or the pale grey of "not calculated yet" when there is none. tilesNotYet marks the latter.
let shownAs = null, shownComparedAs = -1, tilesNotYet = null, tilesAheadCount = 0;
const NOT_YET_NUMBER = ALL_COLOURS.length + 1;       // the colour number of a tile without a value yet (see shownColours)
function placesAhead() {
  if (!calculations || !calculations.partials.size || !shares) return null;
  const target = targetOfPlaces(), used = [];
  // Kept: what belongs to a place that counts and is not in the sums yet (or not with a weight).
  calculations.forgetPartials((key) => target.has(key) && !(accumulator.weightOf(key) > 0));
  for (const [key, parts] of calculations.partials) used.push({ key, weight: target.get(key).weight, parts });
  if (!used.length) return null;
  const ahead = { keys: used.map((entry) => entry.key + "*" + entry.weight + "/" + entry.parts.length).join("\n"), sums: new Float32Array(tiles.count), weights: new Float32Array(tiles.count) };
  const noConnection = settings.noConnectionMinutes, hours = [];
  for (let hour = 0; hour < 24; hour++) if (shares[hour] > 0) hours.push(hour);
  const own = new Float32Array(tiles.count), isKnown = new Uint8Array(tiles.count);
  for (const { weight, parts } of used) {
    isKnown.fill(0);
    // The coarse preview first, then the tiles that are known exactly, which replace it where they lie.
    for (const partial of [...parts].sort((first, second) => Boolean(second.standsFor) - Boolean(first.standsFor))) {
      // A coarse preview: each of its tiles stands for all tiles of its hexagon (the tiles from it to the next one's).
      const groupEnds = partial.standsFor && partial.standsFor.groupEnds;
      for (let index = 0, base = 0; index < partial.tiles.length; index++, base += 24) {
        let sum = 0, connected = false;
        for (const hour of hours) { const minutes = partial.minutes[base + hour]; sum += shares[hour] * minutes; if (minutes < noConnection) connected = true; }
        const tile = partial.tiles[index], value = connected ? sum : NaN;
        if (groupEnds) for (let member = tile; member < groupEnds[index]; member++) { own[member] = value; isKnown[member] = 1; }
        else { own[tile] = value; isKnown[tile] = 1; }
      }
    }
    for (let tile = 0; tile < tiles.count; tile++) if (isKnown[tile]) { ahead.sums[tile] += weight * own[tile]; ahead.weights[tile] += weight; }
  }
  return ahead;
}
// The time of each place, and the map by the longest trip instead of the average. Everything here waits until every single
// result has been seen for the hours that count; until then a tile shows its average alone.
const placeTimes = createPlaceTimes(settings.noConnectionMinutes);
let acrossPlaces = "average", collectingTimes = false;
// More tiles or more parts of the day need more memory per place, so fewer places have their own times.
function isSeveralOn(count) {
  const mostPlaces = calculations.isPhone ? settings.severalMostPlacesOnPhones : settings.severalMostPlaces, mostMegabytes = calculations.isPhone ? settings.severalMostMegabytesOnPhones : settings.severalMostMegabytes;
  return count > 1 && count <= mostPlaces && count * tiles.count * 2 * allPartsOfDay().length <= mostMegabytes * 1e6;
}
const partOfHours = (hours, share) => ({ text: [...new Set(hours)].sort((one, other) => one - other).join(), share });
const allPartsOfDay = () => state.dayparts.filter((daypart) => daypart.hours.length).map((daypart) => partOfHours(daypart.hours, 0));
// The night, a part of the day mostly between 23 and 5, has weight 0 at first: "Overall" leaves it out, and the card names
// it by itself. With a weight of its own it counts like any other part.
const isNightPart = (daypart) => daypart.hours.filter((hour) => hour === 23 || hour < 5).length > daypart.hours.length / 2;
const nightsApart = () => state.dayparts.filter((daypart) => !(daypart.weight > 0) && isNightPart(daypart));
const nightIsApart = () => state.activeDaypart < 0 && Boolean(shares) && !nightCounts() && nightsApart().length > 0;
// The card names the night with the other parts of the day (daypartLineOf); this line is for "Longest trip".
function nightLineOf(tile) {
  if (!nightIsApart() || !longestShown() || !tileValues || tilesNotYet) return "";
  const nights = nightsApart(), parts = nights.map((daypart) => partOfHours(daypart.hours, 1 / nights.length)), times = countedKeys().map((key) => placeTimes.at(key, tile, parts));
  return "at night: " + minutesText(times.some((time) => time !== time) ? NaN : Math.max(...times));
}
// The parts of the day that count now, with their shares: together the same as hourShares.
function partsThatCount() {
  if (state.activeDaypart >= 0) { const { hours } = state.dayparts[state.activeDaypart]; return hours.length ? [partOfHours(hours, 1)] : []; }
  const counted = state.dayparts.filter((daypart) => daypart.weight > 0 && daypart.hours.length), sum = counted.reduce((total, daypart) => total + daypart.weight, 0);
  return counted.map((daypart) => partOfHours(daypart.hours, daypart.weight / sum));
}
const countedKeys = () => [...new Set(countedJobs.map((job) => calculations.keyOf(job)))];
const severalIsWhole = () => isSeveralOn(countedJobs.length) && Boolean(shares) && countedJobs.length === wantedJobs().length && !refinement && !homePreviewShown();
const placeTimesReady = () => { if (!severalIsWhole()) return false; const parts = partsThatCount(); return parts.length > 0 && countedKeys().every((key) => placeTimes.has(key, parts)); };
// What the map shows of several places: "average", "longest", or in the trial "fairness" "fair" (minutes) and "fairness" (per cent).
const acrossChoices = () => (trialChoice("fairness") === "on" ? FAIRNESS_CHOICES : ACROSS_PLACES);
const acrossShown = () => (acrossPlaces !== "average" && placeTimesReady() ? acrossPlaces : "average");
const longestShown = () => acrossShown() === "longest";
let fairnessValues = null;          // per tile in per cent while the map shows it; tileValues then holds the average
const isFairnessChosen = () => acrossPlaces === "fair" || acrossPlaces === "fairness";
const timesNameOf = (key, parts) => "times|" + key + "|" + parts.map((part) => part.text).join("/");
// The places whose own times are nowhere to be had, because only the sums of a list were kept or are ready-made. They are
// calculated once somebody wants to know: a tile is chosen, or the longest trip is shown.
function timesToCalculate(target) {
  if (!(state.selection || acrossPlaces !== "average") || !isSeveralOn(target.size) || refinement) return [];
  const parts = allPartsOfDay();
  return [...target].filter(([key]) => !placeTimes.has(key, parts) && !calculations.has(key) && !(store && store.has(timesNameOf(key, parts)))).map(([, entry]) => entry.job);
}
// The average comes first: the times of the place that was added last are read off its result once the map shows it.
let waitingTimes = null;            // { key, minutes }
function takeWaitingTimes() {
  const waiting = waitingTimes; waitingTimes = null;
  if (!waiting || waiting.minutes.length !== tiles.count * 24 || !targetOfPlaces().has(waiting.key)) return false;
  placeTimes.put(waiting.key, waiting.minutes, allPartsOfDay());
  return true;
}
const isCalculating = () => Boolean(calculations.state.running || calculations.openCount());
let timesTimer = null;
// Collects what is missing from this browser's storage, for example after a reload, and keeps there what is new: packing
// takes the processor away from the calculations, so it waits until none is under way.
async function collectPlaceTimes() {
  if (calculations && !isSeveralOn(wantedJobs().length) && !refinement) { placeTimes.clear(); return; }      // one place, or too many: nothing is held
  if (collectingTimes || combining || waitingTimes || !severalIsWhole()) return;
  const keys = countedKeys(), parts = allPartsOfDay(), count = tiles.count;
  collectingTimes = true;
  let isNew = false, isToKeep = false;
  try {
    placeTimes.keepOnly(keys, parts);
    for (const key of keys) {
      const name = timesNameOf(key, parts), isKept = Boolean(store && store.has(name));
      if (placeTimes.has(key, parts)) { if (store && !isKept) isToKeep = true; continue; }
      const bytes = isKept ? await store.read(name) : null;
      if (tiles.count !== count) return;
      if (bytes && placeTimes.fromBytes(key, bytes, parts, count)) { isNew = true; continue; }
      const minutes = await calculations.minutesInPassing(key);
      if (tiles.count !== count) return;
      if (!minutes) continue;                      // being calculated (see timesToCalculate)
      placeTimes.put(key, minutes, parts); isNew = isToKeep = true;
    }
  } finally { collectingTimes = false; }
  if (isToKeep && store) { clearTimeout(timesTimer); timesTimer = setTimeout(keepPlaceTimes, settings.millisecondsBeforeSumsAreKept); }
  if (isNew) { showValues(); renderSwitches(); if (timesToCalculate(targetOfPlaces()).length) refreshValuesSoon(); }
}
async function keepPlaceTimes() {
  if (isCalculating() || combining) { clearTimeout(timesTimer); timesTimer = setTimeout(keepPlaceTimes, settings.millisecondsBeforeSumsAreKept); return; }
  const parts = allPartsOfDay();
  if (!severalIsWhole()) return;
  for (const key of countedKeys()) { const name = timesNameOf(key, parts); if (isCalculating()) break; if (placeTimes.has(key, parts) && !store.has(name)) await store.write(name, placeTimes.toBytes(key, parts)); }
}
// "Compare with here": the tile everything is compared with, { tile, latitude, longitude, name }, or null. It is for this visit
// only and is not kept. While that tile has no value (nothing calculated yet, no connection) the map shows travel times.
let here = null;
const hereValue = () => (here && tileValues && !(tilesNotYet && tilesNotYet[here.tile]) ? tileValues[here.tile] : NaN);
const isComparing = () => { const value = hereValue(); return value === value; };
function compareWith(selection) {
  here = selection ? { tile: selection.tile, latitude: tiles.latitudeE7[selection.tile] / 1e7, longitude: tiles.longitudeE7[selection.tile] / 1e7, name: (state.places.find((place) => place.tile === selection.tile) || selection).name.replace(/^Near /, "") } : null;
  mapView.setHere(here); showValues();
  announce(here ? "The map now shows where it is quicker or slower than " + here.name : "Comparison ended. The map shows travel times.");
}
const quickerOrSlower = (difference) => (Math.abs(difference) < 0.5 ? "the same" : minutesText(Math.abs(difference)) + (difference < 0 ? " quicker" : " slower"));
function differenceLine(tile) {
  const difference = tileValues[tile] - hereValue();
  if (!isComparing() || tile === here.tile || difference !== difference) return "";
  return Math.abs(difference) < 0.5 ? "<b>As quick</b> as " + escapeText(here.name) : "<b>" + quickerOrSlower(difference) + "</b> than " + escapeText(here.name);
}
function renderCompareLegend() {
  const box = element("compareLegend");
  document.body.classList.toggle("comparing", isComparing());
  box.hidden = !here;
  if (!here) { box.textContent = ""; return; }
  if (!box.childElementCount) {
    const border = (minutes) => "<span>" + (Math.abs(minutes) < 60 ? Math.abs(minutes) : Math.abs(minutes) / 60 + " h") + "</span>";
    box.innerHTML = "<div id=\"compareSentence\"></div><div id=\"compareScale\"><div class=\"compareWords\"><span>quicker</span><span>about the same</span><span>slower</span></div><div class=\"legendBar\">" + COMPARE_COLOURS.map((colour) => "<span style=\"background:" + colour + "\"></span>").join("") +
      "</div><div class=\"legendEnds\" style=\"justify-content:space-evenly\">" + COMPARE_BORDERS.map(border).join("") + "</div></div><div id=\"compareFramed\"></div><button id=\"compareEnd\" type=\"button\" class=\"quiet\">" + COMPARE_END + "</button>";
    element("compareEnd").onclick = () => compareWith(null);
  }
  element("compareScale").hidden = !isComparing(); element("compareFramed").hidden = !framed;
  element("compareFramed").innerHTML = framed ? "<span class=\"frameSwatch\"></span>" + framedSentence(state.direction === "to") : "";
  element("compareSentence").innerHTML = isComparing() ? compareSentence(escapeText(here.name), countedJobs.map((job) => escapeText(job.name)), state.direction === "to", longestShown())
    : !tileValues || (tilesNotYet && tilesNotYet[here.tile]) ? "Calculating…" : apartLineOf(here.tile) || escapeText(here.name) + " takes more than 24 h, so there is nothing to compare with.";
}
// Trial "quicker": what another spot saves every place at least, compared with a tile. NaN: nothing to say (one place, one of
// the places itself, a place without a connection, or the places' own times are not there).
const isQuickerOn = () => trialChoice("quicker") === "on" && placeTimesReady() && countedKeys().length > 1;
let savingKnown = { name: "", saving: NaN }, framed = null, framedFor = "";       // framed: per tile 1 inside the frame
const placeReaders = () => { const parts = partsThatCount(); return countedKeys().map((key) => placeTimes.reader(key, parts)); };
function savingAt(tile) {
  if (!isQuickerOn() || state.places.some((place) => place.tile === tile)) return NaN;
  const name = shownAs + "|" + countedKeys().join() + "|" + tile + "|" + tiles.count;
  if (savingKnown.name !== name) savingKnown = { name, saving: savingForAll(placeReaders(), tile, tiles.count, (other) => tiles.population[other] > 0) };
  return savingKnown.saving;
}
const framedNameOf = (showAs) => (here && showAs && isQuickerOn() ? showAs + "|" + here.tile + "|" + tiles.count : "");
// The picture of the last visit. The values behind the colours take seconds to read back; the colours alone are one byte per
// tile. They are kept when a view is complete, and painted at the next visit until the values are there. The name holds
// everything the colours depend on: under any other name the picture is not shown.
let lastPicture = null, pictureKeptAs = "", pictureTimer = null;
const tileMarks = new WeakMap();
// Names the tiles and their order, by every 16th tile.
function tileMarkOf(tiles) {
  if (!tileMarks.has(tiles)) { let mark = 7; for (let tile = 0; tile < tiles.count; tile += 16) mark = Math.imul(mark ^ tiles.low[tile], 16777619) ^ tiles.high[tile]; tileMarks.set(tiles, tiles.count + "/" + mark); }
  return tileMarks.get(tiles);
}
function pictureName() {
  const pictureShares = hourShares(state.dayparts, state.activeDaypart), target = calculations && pictureShares ? targetOfPlaces() : null;
  if (!target || !target.size) return "";
  return shortHash([dataVersionOf(manifest), tileMarkOf(tiles), signatureOf([...target].map(([key, entry]) => [key, entry.weight])), Array.from(pictureShares).join(","), state.filterMinutes, FIELD_ENDS.join(","), SHOWN_COLOURS.join(",")].join("|"));
}
const pictureOfLastVisit = () => (!tileValues && lastPicture ? lastPicture.numbers : null);
async function showPictureOfLastVisit() {
  const kept = store ? await store.readPicture() : null;
  if (!kept || tileValues || kept.numbers.length !== tiles.count || kept.name !== pictureName()) return;
  lastPicture = kept; pictureKeptAs = kept.name;
  drawHexagons(true);
}
// The visitor has changed something before the values were there: the colours of the last visit are no longer the answer.
function dropPictureOfOtherView() {
  if (!lastPicture || lastPicture.name === pictureName()) return;
  lastPicture = null;
  if (!tileValues) drawHexagons(true);
}
// The colours of the views looked at last, by their names. Going back to one of them shows its colours at once, also where its values have to
// be read back first (a phone holds the values of one view only).
const recentPictures = new Map();
const pictureIsWhole = () => foregroundComplete && !combining && !refinement && tileValues && !tilesNotYet && acrossShown() === "average" && !homePreviewShown() && !isComparing();
function rememberPicture() {
  const name = pictureIsWhole() ? pictureName() : "";
  if (!name) return;
  recentPictures.delete(name); recentPictures.set(name, filteredTiles());
  while (recentPictures.size > settings.recentPictures) recentPictures.delete(recentPictures.keys().next().value);
}
function showRecentPicture() {
  if (here || acrossPlaces !== "average") return;                                 // compared with a tile, or by fairness, the map shows other colours than these
  const name = calculations && recentPictures.size ? pictureName() : "", numbers = recentPictures.get(name);
  if (!numbers || numbers.length !== tiles.count || [...targetOfPlaces().keys()].every((key) => calculations.isInMemory(key))) return;
  lastPicture = { name, numbers, isRecent: true };
  showValues();
  if (lastPicture) drawHexagons(true);
}
// Kept once the view has stood complete for a moment. The map by the longest trip is not kept: every visit starts with the average.
function keepPictureSoon() {
  clearTimeout(pictureTimer);
  if (store) pictureTimer = setTimeout(async () => {
    if (!pictureIsWhole()) return;
    rememberPicture();
    const name = pictureName();
    if (name && name !== pictureKeptAs && await store.keepPicture(name, filteredTiles())) pictureKeptAs = name;
  }, settings.millisecondsBeforePictureIsKept);
}
// quietly: nothing in view has changed (a preview of the rest of the map has come in), so the map is not painted again now.
// The countries in use that no chain of links joins to every place that counts, with their tiles: [{ key, from, to, others }].
const keysOfCountedPlaces = () => [...new Set(state.places.filter((place) => place.weight > 0).map((place) => keyOfTile(place.tile)))];
const rangesApart = () => (countries && tiles && state.places.length ? tileRangesApart(countries, tiles.homeCount, keysOfCountedPlaces()) : []);
// "0 min to itself" says nothing: the tile of the only place is just named as that.
const isTheOnlyPlace = (tile) => state.places.length === 1 && state.places[0].tile === tile;
function apartLineOf(tile) {
  const range = rangesApart().find(({ from, to }) => tile >= from && tile < to);
  if (!range) return "";
  const others = range.others.map((key) => (key === HOME_KEY ? "Germany" : countryNames([key]))), isIsland = ISLANDS_WITHOUT_WAY.includes(range.key) || range.others.every((key) => ISLANDS_WITHOUT_WAY.includes(key));
  return escapeText(nameWithCapital(range.key) + (range.key === "netherlands" ? " are" : " is") + " not connected with " + others.join(" or ") + " on this map" + (isIsland ? "." : " yet."));
}
// Whether the places that count lie in countries that nothing joins: then no tile has a travel time to all of them.
const placesAreApart = () => { const keys = keysOfCountedPlaces(); return rangesApart().some(({ key }) => keys.includes(key)); };
const APART_TEXT = "Nothing connects these places yet, so no tile reaches all of them.";
function showValues(quietly) {
  if (here && !state.places.length) { here = null; mapView.setHere(null); }
  if (!acrossChoices().some((choice) => choice.key === acrossPlaces)) acrossPlaces = "average";
  shares = hourShares(state.dayparts, state.activeDaypart);
  const waitsForFile = homePreviewIsComing();
  countedJobs = calculations && !waitsForFile ? wantedJobs().filter((job) => accumulator.weightOf(calculations.keyOf(job)) > 0) : [];
  const ahead = heldBack || waitsForFile ? null : placesAhead();
  const preview = homePreviewShown();
  if (preview) countedJobs = wantedJobs();
  const showAs = preview ? "ready-made for Germany|" + homePreview.signature + "|" + homePreview.sharesText : shares && (countedJobs.length || ahead) ? accumulator.version + "|" + shares.join(",") + (ahead ? "|" + ahead.keys : "") + "|" + acrossShown() : "";
  const comparedAs = here ? here.tile : -1;
  if (!combining) collectPlaceTimes();
  if (showAs === shownAs && comparedAs === shownComparedAs && Boolean(tileValues) === Boolean(showAs) && framedNameOf(showAs) === framedFor) { renderSelection(); return; }
  shownAs = showAs; shownComparedAs = comparedAs;
  tilesNotYet = null; tilesAheadCount = 0; fairnessValues = null;
  if (showAs) {
    if (preview) { tileValues = new Float32Array(tiles.count).fill(NaN); tileValues.set(homePreview.values); tilesNotYet = new Uint8Array(tiles.count).fill(1, tiles.homeCount); }
    else {
      const across = acrossShown(), keys = countedKeys(), parts = partsThatCount(), acrossTiles = (valueOf) => { const target = targetOfPlaces(); return placeTimes.across(keys, keys.map((key) => target.get(key).weight), parts, valueOf); };
      tileValues = across === "longest" ? placeTimes.longest(keys, parts) : across === "fair" ? acrossTiles(fairToAllOf) : accumulator.values(shares, ahead);
      if (across === "fairness") fairnessValues = acrossTiles(fairnessOf);
    }
    tilesWithoutConnection = 0; smallestValue = Infinity; largestValue = -Infinity;
    if (ahead && !preview) {
      if (!countedJobs.length) tilesNotYet = new Uint8Array(tiles.count);
      for (let tile = 0; tile < tiles.count; tile++) if (ahead.weights[tile] > 0) tilesAheadCount++; else if (tilesNotYet) tilesNotYet[tile] = 1;
    }
    const isApart = new Uint8Array(tiles.count); for (const { from, to } of rangesApart()) isApart.fill(1, from, to);
    for (let tile = 0; tile < tileValues.length; tile++) { const value = tileValues[tile]; if (value !== value) { if (!isApart[tile] && (!tilesNotYet || !tilesNotYet[tile])) tilesWithoutConnection++; } else { if (value < smallestValue) smallestValue = value; if (value > largestValue) largestValue = value; } }
  } else tileValues = null;
  if (tileValues) lastPicture = null;
  colouredTiles = !tileValues ? null : isComparing() ? compareNumbersOf(tileValues, hereValue(), NOT_YET_NUMBER + 1 + FAIRNESS_COLOURS.length) : fairnessValues ? fairnessNumbersOf(fairnessValues, NOT_YET_NUMBER + 1, ALL_COLOURS.length - 1) : colourNumbersOf(tileValues);
  if (tilesNotYet) for (let tile = 0; tile < tiles.count; tile++) if (tilesNotYet[tile]) colouredTiles[tile] = NOT_YET_NUMBER;
  // Nothing in the data leads between all of the places and these countries: no travel time, and not "more than 24 h" either.
  if (colouredTiles) for (const { from, to } of rangesApart()) colouredTiles.fill(NOT_YET_NUMBER, from, to);
  framedFor = framedNameOf(showAs);
  framed = framedFor && isComparing() && savingAt(here.tile) >= LEAST_SAVING ? tilesQuickerForAll(placeReaders(), here.tile, tiles.count) : null;
  drawHexagons(!quietly); renderSelection();
}
// The tiles a calculation starting now should do first: those in view and a margin around it, when the visitor has
// zoomed in far enough for that to be a small part of all tiles. Otherwise null: everything in one go.
function tilesInViewFirst() {
  if (!mapView || !tiles) return null;
  const box = mapView.box(settings.viewFirstMarginShare), most = settings.viewFirstLargestShareOfTiles * tiles.count;
  const found = tilesInBox(tiles, box.west, box.south, box.east, box.north);
  return found.length && found.length < most ? Int32Array.from(found) : null;
}
// Coarse first: one tile of every hexagon of the coarser resolution settings.coarseFirstResolution, evenly over the
// whole map: { tiles: the first tile of each hexagon, groupEnds: per hexagon, the number of the tile after its last }.
// The tiles are sorted by their id, so the tiles of one hexagon follow each other, and the first is its middle tile
// wherever that one exists.
const coarseSamples = new Map();
function coarseTilesFirst(resolution = settings.coarseFirstResolution) {
  if (!tiles || !(resolution > 0 && resolution < tiles.resolution)) return null;
  if (coarseSamples.has(resolution)) return coarseSamples.get(resolution);
  const first = [], ends = [];
  let lastHigh = -1, lastLow = -1;
  for (let tile = 0; tile < tiles.count; tile++) {
    const [high, low] = parentIdentifier(tiles.high[tile], tiles.low[tile], resolution);
    if (high !== lastHigh || low !== lastLow) { if (first.length) ends.push(tile); first.push(tile); lastHigh = high; lastLow = low; }
  }
  ends.push(tiles.count);
  const coarseSample = { resolution, tiles: Int32Array.from(first), groupEnds: Int32Array.from(ends) };
  coarseSamples.set(resolution, coarseSample);
  return coarseSample;
}
// What a calculation starting now does first, in stages: the tiles in view when the visitor has zoomed in, then a
// coarse sample of the whole map (which is what is seen at once when the map is moved or zoomed out meanwhile).
// The coarse preview is asked of one calculation at a time, and only where it is painted: for the first picture of a
// list and for a single place added. For every place of a list it would cost time and show nothing new.
function tilesToDoFirst(runningAlongside) {
  if (refinement && accumulator.placeCount) return null;              // tiles sent ahead would show small and large ones of one country side by side
  const inView = tilesInViewFirst(), coarse = !runningAlongside && (!tileValues || calculations.openCount() <= 1) ? coarseTilesFirst() : null, stages = [];
  if (inView) stages.push({ tiles: inView, standsFor: null });
  if (coarse) stages.push({ tiles: coarse.tiles, standsFor: { groupEnds: coarse.groupEnds } });
  // With fine tiles a second preview follows: one tile for every coarse tile.
  const second = coarse && tiles.resolution > 8 && settings.coarseFirstResolution < 8 ? coarseTilesFirst(8) : null;
  if (second) stages.push({ tiles: second.tiles, standsFor: { groupEnds: second.groupEnds } });
  return stages.length ? stages : null;
}
// The places that count, per calculation: key -> { weight, job }. Places on the same tile share a calculation; their weights add up.
function targetOfPlaces(view) {
  const target = new Map();
  for (const job of wantedJobs(view)) { const key = calculations.keyOf(job), entry = target.get(key); if (entry) entry.weight += job.weight; else target.set(key, { weight: job.weight, job }); }
  return target;
}
// The order in which a list is calculated: the place nearest the weighted middle of all its places first, the others
// as they stand in the list. That place alone gives the best first picture of the whole list; the end result does not
// depend on the order.
function middleFirst(jobs, target) {
  if (!settings.centralPlaceFirst || jobs.length < 2) return jobs;
  let weightSum = 0, latitude = 0, longitude = 0, nearest = null, nearestDistance = Infinity;
  for (const entry of target.values()) { weightSum += entry.weight; latitude += entry.weight * tiles.latitudeE7[entry.job.tile]; longitude += entry.weight * tiles.longitudeE7[entry.job.tile]; }
  latitude /= weightSum; longitude /= weightSum;
  const narrowing = Math.cos(latitude / 1e7 * Math.PI / 180);                    // a degree of longitude is shorter than one of latitude
  for (const [key, entry] of target) {
    const distance = Math.hypot(tiles.latitudeE7[entry.job.tile] - latitude, (tiles.longitudeE7[entry.job.tile] - longitude) * narrowing);
    if (distance < nearestDistance) { nearestDistance = distance; nearest = key; }
  }
  const position = jobs.findIndex((job) => calculations.keyOf(job) === nearest);
  return position > 0 ? [jobs[position], ...jobs.slice(0, position), ...jobs.slice(position + 1)] : jobs;
}
// Names exactly one set of places with their weights, direction, kind of day and ticket setting (all part of the keys).
const signatureOf = (keysAndWeights) => keysAndWeights.map(([key, weight]) => key + "*" + weight).sort().join("\n");
const sumsSignature = () => signatureOf(accumulator.keys().map((key) => [key, accumulator.weightOf(key)]));
const sumNameOf = (signature) => "sum-" + shortHash(signature);
// The site's ready-made result for exactly these places and weights in their view (prestore_lists.mjs), or null.
// With other countries on they are not the values asked for (trips through those countries are missing): see homePreview.
const readyMadeOf = (target) => (countries ? null : readyMadeForGermany(target));
function readyMadeForGermany(target) {
  const entries = [...target.values()], prestored = manifest.prestored;
  if (!prestored || !prestored.reader || !entries.length) return null;
  // They are made for the mixed tile set. The coarse set reads them too (its tiles are part of the mixed ones) and finds
  // them by the lists of lists.json, whose places it holds as coarse tiles (coarseReadyMade, filled when the lists are loaded).
  const key = listKeyOf(entries.map((entry) => ({ identifierText: entry.job.identifierText, weight: entry.weight })));
  const list = tiles.tileSet === "coarse" ? coarseReadyMade.get(key) : prestored.lists[key];
  const file = list ? list.files[viewNameOf(entries[0].job)] : null;
  return file && !readyMadeThatFailed.has(file.file) ? file : null;
}
const readyMadeThatFailed = new Set(), coarseReadyMade = new Map();
// Reads what was kept in this browser (compact.js) or made ready by the site (listfile.js). null: it cannot be used.
let listReader = null;             // the compiled reader of the ready-made lists, once one is needed
async function readKeptOrReadyMade(bytes) {
  if (!isListFile(bytes)) return decodeSums(bytes, true);
  try {
    listReader = listReader || fetchDataFile(manifest.prestored.reader.file).then((code) => WebAssembly.compile(code));
    return await decodeListFile(bytes, await listReader, tiles, tiles.mixedCount, true);
  } catch (error) { listReader = null; return null; }
}
// Puts the sums of a file into the accumulator given, if they are the sums of exactly the target's places.
async function takeOverCompact(bytes, target, into) {
  // In the coarse tile set a ready-made file gives its coarse tiles, and its places are the coarse tiles around them.
  const decoded = bytes ? await readKeptOrReadyMade(bytes) : null, description = decoded && decoded.description;
  if (!decoded || decoded.tileCount !== into.tileCount || !description || !Array.isArray(description.places) || description.places.length !== target.size || decoded.gaps.length !== target.size) return false;
  const placesOfFile = [], coarseTextOf = (text) => { const [high, low] = parentIdentifier(parseInt(text.slice(0, -8), 16), parseInt(text.slice(-8), 16), 8); return high.toString(16) + low.toString(16).padStart(8, "0"); };
  for (const place of description.places) {
    const key = calculations.keyOf({ identifierText: decoded.isCoarse ? coarseTextOf(place.identifierText) : place.identifierText, direction: description.direction, kindOfDay: description.kindOfDay, ticketMode: description.ticketMode }), entry = target.get(key);
    if (!entry || entry.weight !== place.weight || placesOfFile.some((taken) => taken.key === key)) return false;
    placesOfFile.push({ key, weight: entry.weight, job: entry.job });
  }
  into.fromCompact(decoded, placesOfFile);
  return true;
}
// The sums of an accumulator with what the compact layout needs besides, as the result store takes them (store.writeSums).
function sumsToKeep(from) {
  const content = from.toCompact(), job = from.jobOf(from.keys()[0]);
  return { tileCount: content.tileCount, sums: content.sums, weightSum: content.weightSum, gaps: content.gaps, tolerance: settings.keptSumToleranceMinutes, toleranceShare: settings.keptSumToleranceShare, referenceCount: settings.keptSumReferenceCount,
    description: { direction: job.direction, kindOfDay: job.kindOfDay, ticketMode: job.ticketMode, places: content.places } };
}
// The sums of every list of two places or more are kept once they are complete and have stopped changing: a reload then
// shows the picture from this one file, and a list too long for its single results to be kept has nothing else.
// The sums are copied when they are handed over, and packed and written by one of the store's workers.
let sumWaiting = "";               // the signature of complete sums that are still to be kept, or ""
async function keepSumsNow() {
  clearTimeout(sumTimer);
  const signature = sumWaiting; sumWaiting = "";
  if (!signature || combining || refinement || sumsSignature() !== signature) return;
  sumKept = signature;
  if (!(await store.writeSums(sumNameOf(signature), sumsToKeep(accumulator))) && sumKept === signature) sumKept = "";
  updatePreparation();
}
function keepSumsSoon() {
  clearTimeout(sumTimer); sumWaiting = "";
  const signature = sumsSignature();
  // One place alone needs no sums: its own result is kept. Sums that came from a file are that file.
  if (!store || refinement || accumulator.placeCount < 2 || signature === sumKept || accumulator.isFromFile) return;
  sumWaiting = signature;
  sumTimer = setTimeout(keepSumsNow, settings.millisecondsBeforeSumsAreKept);
}
// With other countries on, a ready-made list is calculated in this browser like any other. Until that is done the page
// shows its ready-made values for Germany, which leave out trips through the other countries, and the other countries in
// the pale grey of "not calculated yet". Only one value per tile is held, so that it costs a phone no memory meanwhile.
let homePreview = null;            // { signature, sharesText, values } or, while it is being loaded, { signature, sharesText }
async function loadHomePreview(target, signature) {
  const counted = hourShares(state.dayparts, state.activeDaypart), sharesText = counted ? counted.join(",") : "", file = readyMadeForGermany(target);
  if (homePreview && homePreview.signature === signature && homePreview.sharesText === sharesText) return;
  homePreview = file && counted ? { signature, sharesText } : null;
  if (!homePreview) return;
  const loading = homePreview;
  try {
    const bytes = await downloadReadyMade(file.file), into = createAccumulator(tiles.homeCount);
    if (await takeOverCompact(bytes, target, into)) loading.values = into.values(counted); else loading.hasFailed = true;
  } catch (error) { loading.hasFailed = true; /* not reachable: the page waits for its own calculation */ }
  if (homePreview === loading) { showValues(); renderStatus(); }
}
const homePreviewFits = () => Boolean(homePreview && !heldBack && shares && homePreview.sharesText === shares.join(",") && homePreview.signature === signatureOf([...targetOfPlaces()].map(([key, entry]) => [key, entry.weight])) && sumsSignature() !== homePreview.signature);
const homePreviewShown = () => Boolean(homePreview && homePreview.values) && homePreviewFits();
// Until the file is there nothing is shown: the first few places of a list would give a picture that the file's values replace at once.
const homePreviewIsComing = () => Boolean(homePreview && !homePreview.values && !homePreview.hasFailed) && homePreviewFits();

const letGoOfResults = () => calculations.letGo((minutes) => accumulator.holds(minutes) || Boolean(waitingTimes && waitingTimes.minutes.buffer === minutes.buffer));

// Brings the hourly sums in line with the places, their weights and the results at hand, asks for the calculations
// that are still needed, then shows the values. Only the places that changed are read or calculated.
async function refreshValues() {
  if (!calculations) return;
  if (combining) { changedWhileCombining = true; return; }
  combining = true;
  let complete = false;
  foregroundComplete = false;
  try {
    for (;;) {
      changedWhileCombining = false;
      const target = targetOfPlaces(), signature = signatureOf([...target].map(([key, entry]) => [key, entry.weight])), isLong = target.size > calculations.resultsKeptInMemory;
      // The sums of exactly these places are at hand: kept in this browser from an earlier visit, an earlier view or the
      // background, or ready-made on the site (the prestored lists). They are taken over as they are, unless every single
      // result of a short list is in memory: those are exact (what the browser keeps of them is not).
      const lackingAfresh = [...target.keys()].filter((key) => !calculations.has(key)).length;
      const notInMemory = [...target.keys()].filter((key) => !calculations.isInMemory(key)).length;
      if (target.size && signature !== sumsSignature() && (isLong || notInMemory > 0)) {
        const name = sumNameOf(signature), isKept = Boolean(store && store.has(name)), readyMade = isKept ? null : readyMadeOf(target);
        if (isKept || readyMade) {
          combiningText = isKept ? "Loading the stored result for " + target.size + " places" : "Loading the ready-made result for " + target.size + " places (" + (readyMade.bytes / 1e6).toFixed(1) + " MB)"; renderStatus();
          let bytes = null;
          if (isKept) bytes = await store.read(name, true);
          else try { bytes = await downloadReadyMade(readyMade.file); } catch (error) { /* not reachable: calculated instead */ }
          if (await takeOverCompact(bytes, target, accumulator)) { sumKept = signature; if (!isKept && store) store.write(name, [bytes]); }
          else { accumulator.reset(); if (isKept) await store.remove(name); else readyMadeThatFailed.add(readyMade.file); }           // damaged, or another list under the same name
          continue;
        }
      }
      const changes = [];
      for (const key of accumulator.keys()) if (!target.has(key)) changes.push({ key, weight: 0, job: accumulator.jobOf(key) });
      for (const [key, entry] of target) if (accumulator.weightOf(key) !== entry.weight) changes.push({ key, weight: entry.weight, job: entry.job });
      // A change needs the place's own result. Where that is not at hand it is calculated, also for a place that only has
      // to be taken out of the sums. Starting afresh is better when it needs fewer calculations or when no place stays as it is.
      const lacking = changes.filter((change) => !calculations.has(change.key));
      const unchanged = accumulator.placeCount - changes.filter((change) => accumulator.weightOf(change.key) > 0).length;
      if (accumulator.placeCount && (lacking.length > lackingAfresh || unchanged === 0)) { accumulator.reset(); continue; }
      // Sums taken over from a file carry its loss. When such a list is edited and the single results of its places
      // are at hand, the sums are added up afresh from those, so that the loss of the file does not stay in them.
      if (accumulator.carriesLoss && !refinement && changes.length && !isLong && lackingAfresh <= lacking.length) { accumulator.reset(); continue; }
      if (refinement && lacking.length) calculations.wantFiner([], null);          // what counts has changed: asked for again when the rest is there
      const wantedNow = lacking.map((change) => change.job), wantedKeys = new Set(wantedNow.map((job) => calculations.keyOf(job)));
      calculations.want(middleFirst([...wantedNow, ...timesToCalculate(target).filter((job) => !wantedKeys.has(calculations.keyOf(job)))], target), !isLong);
      if (countries && lacking.length) loadHomePreview(target, signature);
      const ready = changes.filter((change) => calculations.has(change.key));
      if (!ready.length) {
        complete = !changes.length && target.size > 0;
        if (complete) homePreview = null;
        if (refinement && !changes.length) complete = await finishSmallTiles(target, signature) && complete;
        if (changedWhileCombining) continue;
        break;
      }
      // Kept results are unpacked a few at a time side by side, and taken in their order.
      const reading = new Map(), readAhead = store ? store.helperCount : 1;
      for (const [index, change] of ready.entries()) {
        let minutes = calculations.minutesInMemory(change.key);
        if (!minutes) {
          combiningText = "Reading stored results: " + (index + 1) + " of " + ready.length; renderStatus();
          for (const later of ready.slice(index, index + readAhead)) if (!reading.has(later.key) && !calculations.isInMemory(later.key)) reading.set(later.key, calculations.minutes(later.key));
          minutes = await (reading.get(change.key) || calculations.minutes(change.key));
        }
        if (!minutes) break;                                    // gone or damaged: the next round asks for its calculation
        if (!refinement && calculations.isSpread(change.key)) refinement = newRefinement(smallTilesLast);
        if (isSeveralOn(Math.max(2, state.places.length)) && change.weight > 0 && minutes.length === tiles.count * 24) { takeWaitingTimes(); waitingTimes = { key: change.key, minutes }; if (acrossPlaces === "longest") takeWaitingTimes(); }
        accumulator.setWeight(change.key, refinement ? asLargeTiles(minutes, refinement.small) : minutes, change.weight, change.job);
        if (changedWhileCombining) break;
      }
    }
  } finally { combining = false; combiningText = ""; }
  letGoOfResults();
  showValues(); renderStatus();
  renderSwitches();
  if (waitingTimes) setTimeout(() => { if (combining || !takeWaitingTimes()) return; letGoOfResults(); showValues(); renderSwitches(); }, 30);      // the map first
  foregroundComplete = complete;
  if (complete) { keepSumsSoon(); rememberPicture(); keepPictureSoon(); }
  // A short list shown from its kept sums: its single results are brought into memory afterwards, so that a tile can
  // name the places and an edit finds them.
  if (complete && countedJobs.length <= calculations.resultsKeptInMemory) calculations.bringIntoMemory(countedJobs.map((job) => calculations.keyOf(job)));
  updatePreparation();
  lookForLargeTilesSoon();
}
let refreshScheduled = false;
function refreshValuesSoon() { if (!refreshScheduled) { refreshScheduled = true; requestAnimationFrame(() => { refreshScheduled = false; refreshValues(); }); } }

// ---------------------------------------------------------------------------------------------------------------------
// A country without a place has its large tiles only, until the visitor looks closely at it or adds a place in it. Then it
// gets the small ones while the page runs, and keeps them for the rest of the visit. The picture stays as it is: each small
// tile shows what the large one had (refine.js), and only when the places have all been calculated for the small tiles do
// these take their own values, all at once. A place that changes meanwhile counts with the values of the large tiles there too.
let refinement = null;             // while small tiles wait for their own values: { small: their numbers, isWaiting: per tile, sums: over them alone, hasFailed }
let refining = false, smallTilesLast = null, keysLast = [], smallTilesTimer = null;
const countriesThatFailed = new Set();        // whose small tiles could not be loaded: not asked for again and again
const newRefinement = (small) => { const isWaiting = new Uint8Array(tiles.count); for (const tile of small) isWaiting[tile] = 1; return { small, isWaiting, keys: keysLast, sums: createAccumulator(small.length), hasFailed: false }; };
const countryWithLargeTilesAt = (tile) => { const part = countriesAreFine() ? partOfTile(countries, tiles.homeCount, tile) : null; return part && !part.isFine && !countriesThatFailed.has(part.key) ? part.key : ""; };
const until = async (isSo) => { while (!isSo()) await new Promise((resolve) => setTimeout(resolve, 20)); };
// Resolves to whether these countries have their small tiles now.
async function refineCountries(keys) {
  await until(() => !refining);
  keys = keys.filter((key) => countries.parts.some((part) => part.key === key && !part.isFine));
  if (!keys.length) return true;
  refining = true;
  try {
    const next = describeCountries(countryIndex, countries.keys, manifest, (key) => keys.includes(key) || countries.parts.some((part) => part.key === key && part.isFine));
    await until(() => !refinement || refinement.hasFailed);
    if (refinement) return false;
    const { tiles: newTiles, newStart } = await refineCountryTiles(tiles, countries, next, canonicalStations, () => {});
    await until(() => !combining);
    changeTiles(newTiles, next, newStart);
    return true;
  } catch (error) {
    for (const key of keys) countriesThatFailed.add(key);
    return false;
  } finally { refining = false; }
}
// In one go, so that nothing sees half of it.
function changeTiles(newTiles, newCountries, newStart) {
  const target = targetOfPlaces(), signature = signatureOf([...target].map(([key, entry]) => [key, entry.weight])), moved = (job) => Object.assign({}, job, { tile: newStart[job.tile] });
  stopPreparation(); clearTimeout(sumTimer); sumWaiting = sumKept = "";
  const renamed = calculations.changeTiles(newTiles, newCountries, newStart, (key) => target.has(key) || accumulator.weightOf(key) > 0);
  const before = accumulator; accumulator = before.withTiles(newStart, renamed, moved); before.release();
  placeTimes.changeTiles(newStart, renamed);
  keysLast = newCountries.parts.filter((part, index) => part.isFine && !countries.parts[index].isFine).map((part) => part.key);
  tiles = newTiles; countries = newCountries;
  for (const place of state.places) place.tile = newStart[place.tile];
  if (state.selection) state.selection.tile = tileAt(tiles, state.selection.latitude, state.selection.longitude);
  if (here) here.tile = tileAt(tiles, here.latitude, here.longitude);
  if (homePreview) { if (homePreview.signature === signature) homePreview.signature = signatureOf([...targetOfPlaces()].map(([key, entry]) => [key, entry.weight])); else homePreview = null; }
  waitingColours = null; coarseSamples.clear(); shownAs = null;
  smallTilesLast = smallTilesOf(newStart); refinement = target.size || accumulator.placeCount ? newRefinement(smallTilesLast) : null;
  foregroundComplete = false;
  renderMarkers(); renderAbout(); renderCountries(); showValues(); refreshValues();
}
function endRefinement() { calculations.takeOverFiner(refinement.small); refinement = null; }
// The sums hold every place, with the values of the large tiles where small ones are new. Collects what the small tiles have
// themselves and asks for what is missing; puts it in once it is there for every place. Resolves to whether that is done.
async function finishSmallTiles(target, signature) {
  const { small, sums } = refinement, name = sumNameOf(signature);
  if (!target.size) { calculations.wantFiner([], null); endRefinement(); return false; }
  if (refinement.hasFailed) return true;
  if (target.size > 1 && store && store.has(name)) {                       // the whole picture with the small tiles is kept from an earlier visit
    if (await takeOverCompact(await store.read(name, true), target, accumulator)) { sumKept = signature; placeTimes.clear(); calculations.wantFiner([], null); endRefinement(); return true; }
    await store.remove(name);
  }
  for (const key of sums.keys()) {
    const weight = target.has(key) ? target.get(key).weight : 0;
    if (sums.weightOf(key) === weight) continue;
    const own = await calculations.ownMinutesOfSmall(key, small);
    if (!own) { sums.reset(); break; }
    sums.setWeight(key, own, weight, sums.jobOf(key)); placeTimes.putTiles(key, small, own);
  }
  const lacking = [];
  for (const [key, { weight, job }] of target) {
    if (sums.weightOf(key) === weight) continue;
    const own = await calculations.ownMinutesOfSmall(key, small);
    if (own && sums.weightOf(key) !== weight) { sums.setWeight(key, own, weight, job); placeTimes.putTiles(key, small, own); } else if (!own) lacking.push(job);
  }
  if (changedWhileCombining) return false;
  const ofThis = refinement;
  calculations.wantFiner(middleFirst(lacking, target), small, (job, minutes) => {
    const key = calculations.keyOf(job), entry = targetOfPlaces().get(key);
    if (refinement === ofThis && entry && !(sums.weightOf(key) > 0)) { sums.setWeight(key, minutes, entry.weight, job); placeTimes.putTiles(key, small, minutes); }
    if (!calculations.finerOpenCount() || !entry) refreshValues(); else renderStatus();
  }, () => { ofThis.hasFailed = true; refreshValues(); });
  if (lacking.length) return false;
  accumulator.takeTiles(small, sums); endRefinement();
  return true;
}
// Whether a country with large tiles is in view closely enough; asked when the map rests and when the calculations are done.
function lookForLargeTilesSoon() { clearTimeout(smallTilesTimer); if (countries && !countries.isFine && countriesAreFine()) smallTilesTimer = setTimeout(lookForLargeTiles, settings.millisecondsBeforeSmallTiles); }
function lookForLargeTiles() {
  if (!calculations || refining || refinement || combining || heldBack || (wantedJobs().length && !foregroundComplete)) return;
  const box = mapView.box(0);
  if (mapView.hexagonPixels(box, 8) < settings.largeTilePixelsThatAskForSmall) return;
  const keys = new Set(Array.from(tilesInBox(tiles, box.west, box.south, box.east, box.north), countryWithLargeTilesAt).filter(Boolean));
  if (keys.size) refineCountries([...keys]);
}

// Paints the tiles of the visible part of the map and a margin around it. whileMoving: the map is still being dragged or
// zoomed; then a small change of zoom alone is no reason to paint again, as the picture is stretched with the map.
let waitingColours = null, lastPaintEnd = 0, lastPaintMilliseconds = 0;
// What to paint now: a colour number per tile, the colours behind the numbers, and which tiles wait for values of their own.
function coloursNow() {
  // Without values (no place chosen yet, or the first result still being calculated): every tile in a pale grey.
  // Until the values are there, the colours of the last visit stand in for them if they were kept for this very view.
  const kept = pictureOfLastVisit(), waiting = !tileValues && !kept;
  if (waiting && !waitingColours) waitingColours = new Uint8Array(tiles.count);
  return { numbers: waiting ? waitingColours : kept || filteredTiles(), colourList: waiting ? [settings.notCalculatedYetColour] : shownColours(), waitsForValues: refinement ? refinement.isWaiting : null };
}
// The graphics processor holds the tiles and draws them for every picture of the map: moving the map then needs no work from
// the page, and new colours are one byte per tile. Where that fails, the canvas below takes over for the rest of the visit.
let graphics = null, graphicsTiles = null, graphicsShown = null, graphicsFailure = "";
function drawByGraphics(evenIfUnmoved) {
  const start = performance.now();
  if (graphicsTiles !== tiles) {
    const made = createHexagonLayer(mapView.map, tiles, tileHeights(tiles), (tile) => cornersOf(tiles.levels[0], tile), (tile) => parentCornersOf(tiles, tile), { opacity: mapView.pictureOpacity(),
      lines: { fromZoom: settings.tileLines.fromZoom, cssWidth: settings.tileLines.cssWidth, rgba: settings.tileLines.colour.match(/[\d.]+/g).map((part, index) => (index < 3 ? part / 255 : Number(part))) },
      onFailure: (reason) => { if (graphics !== made) return; graphicsFailure = reason; leaveGraphics(); drawHexagons(true); } });
    graphics = made; graphicsTiles = tiles; graphicsShown = null;
    mapView.useGraphicsLayer(made.layer);
  }
  const now = coloursNow(), box = mapView.box(0), tilesNow = tiles;
  drawn = { box, zoom: mapView.map.getZoom(), levelNumber: 0, get count() { return tilesInBox(tilesNow, box.west, box.south, box.east, box.north).length; } };
  if (!evenIfUnmoved && graphicsShown === now.numbers) return;
  graphics.setColours(now.numbers, now.colourList, now.waitsForValues); graphicsShown = now.numbers;
  lastPaintEnd = performance.now(); lastPaintMilliseconds = lastPaintEnd - start;
  renderLegend();
}
function leaveGraphics() { graphics = graphicsTiles = graphicsShown = null; mapView.useGraphicsLayer(null); }
function drawHexagons(evenIfUnmoved, whileMoving) {
  if (!mapView || !tiles) return;
  if (!graphicsFailure && !framed && trialChoice("drawing") === "graphics") { drawByGraphics(evenIfUnmoved); return; }       // the frame of the trial "quicker" needs the usual drawing
  if (graphics) leaveGraphics();
  const visible = mapView.box(0), zoom = mapView.map.getZoom();
  const zoomFits = drawn && (whileMoving ? Math.abs(drawn.zoom - zoom) < settings.zoomChangeThatRepaintsWhileMoving : drawn.zoom === zoom);
  if (!evenIfUnmoved && zoomFits && visible.west >= drawn.box.west && visible.east <= drawn.box.east && visible.south >= drawn.box.south && visible.north <= drawn.box.north) return;
  const box = mapView.box(settings.paintedMarginShare), start = performance.now();
  const { numbers: tileColours, colourList: COLOUR_LIST, waitsForValues } = coloursNow();
  let count;
  // Small tiles are stamped into the picture; larger ones are drawn as hexagons, with outlines when zoomed in far.
  // Small tiles without values of their own yet are painted as the large tile they come from, whose middle the first of the seven has.
  const isFirstOfSeven = (tile) => ((tiles.low[tile] >>> 18) & 7) === 0;
  if (mapView.hexagonPixels(box, tiles.resolution) < settings.narrowestHexagonPixels) {
    let numbers = tileColours, kinds = tiles.isFine, colours = COLOUR_LIST;
    if (waitsForValues) {
      numbers = Uint8Array.from(tileColours); kinds = tiles.isFine.slice(); colours = [...COLOUR_LIST, ""];
      for (const tile of refinement.small) if (isFirstOfSeven(tile)) kinds[tile] = 0; else numbers[tile] = COLOUR_LIST.length;
    }
    count = mapView.paintStamps(box, tiles.longitudeE7, tileHeights(tiles), numbers, colours, (tile) => (waitsForValues && waitsForValues[tile] ? parentCornersOf(tiles, tile) : cornersOf(tiles.levels[0], tile)), kinds, isFirstOfSeven);
  }
  else {
    const found = tilesInBox(tiles, box.west, box.south, box.east, box.north), lists = COLOUR_LIST.map(() => []), groups = new Map();
    for (const tile of found) if (COLOUR_LIST[tileColours[tile]]) lists[tileColours[tile]].push(cornersOf(tiles.levels[0], tile));
    // Several fields can share one colour (the grey beyond the filter): their tiles go into one group.
    lists.forEach((list, number) => { if (!list.length || !COLOUR_LIST[number]) return; const group = groups.get(COLOUR_LIST[number]); if (group) for (const corners of list) group.push(corners); else groups.set(COLOUR_LIST[number], list); });
    let layers = groups;
    if (tiles.isFine) {
      // In the mixed tile set: seven fine tiles do not cover exactly the tile of today they come from, which
      // leaves slivers open beside a neighbour that is not split. So three layers: under everything the outline of
      // today's tile in the colour of its middle child, then the tiles of today, then the fine tiles.
      const under = new Map(), coarse = new Map(), fine = new Map();
      under.withoutLines = true;
      for (const tile of found) {
        const colour = COLOUR_LIST[tileColours[tile]];
        if (!colour) continue;
        if (waitsForValues && waitsForValues[tile]) { if (isFirstOfSeven(tile)) { if (!coarse.has(colour)) coarse.set(colour, []); coarse.get(colour).push(parentCornersOf(tiles, tile)); } continue; }
        const layer = tiles.isFine[tile] ? fine : coarse;
        if (!layer.has(colour)) layer.set(colour, []);
        layer.get(colour).push(cornersOf(tiles.levels[0], tile));
        if (tiles.isFine[tile] && ((tiles.low[tile] >>> 18) & 7) === 0) { if (!under.has(colour)) under.set(colour, []); under.get(colour).push(parentCornersOf(tiles, tile)); }
      }
      layers = [under, coarse, fine];
    }
    mapView.paintHexagons(box, layers, zoom >= settings.tileLines.fromZoom ? settings.tileLines : false);
    count = found.length;
  }
  if (framed) mapView.paintFrame(box, framed, tiles.longitudeE7, tileHeights(tiles), (tile) => cornersOf(tiles.levels[0], tile), tiles.isFine, tiles.resolution);
  drawn = { box, zoom, levelNumber: 0, count };
  lastPaintEnd = performance.now(); lastPaintMilliseconds = lastPaintEnd - start;
  renderLegend();
}
// The hexagons as they are painted, without the map around them (for the checks): { width, height, data }.
function shownPicture() {
  if (graphics) { const { width, height, all } = graphics.pixels(); return { width, height, data: new Uint8ClampedArray(all.buffer) }; }
  const canvas = mapView.hexagonCanvas;
  return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
}
// All times the filter slider could stop at (finer than the borders of the colour steps).
function filterStops() {
  const stops = []; let minutes = 0;
  for (const part of settings.filterFineSteps) while (minutes < part.upTo) { minutes += part.every; stops.push(minutes); }
  return stops;
}
// The filter can only be set to times that change something: from the first stop above the shortest value shown (so
// that at least those tiles pass) to the first stop above the longest (everything passes: no filter).
function filterChoices() {
  if (!tileValues || smallestValue > largestValue) return [];
  const stops = filterStops(), stopAbove = (value) => { const number = stops.findIndex((stop) => stop > value); return number < 0 ? stops.length - 1 : number; };
  return stops.slice(stopAbove(smallestValue), stopAbove(largestValue) + 1);
}
// The filter time that applies now: the chosen one brought onto one of the choices; 0 when everything passes.
function filterInForce() {
  if (isComparing()) return 0;                       // trial "compare": the scale of differences knows no filter
  const choices = filterChoices();
  if (!state.filterMinutes || choices.length < 2 || state.filterMinutes >= choices[choices.length - 1]) return 0;
  return choices.find((choice) => choice >= state.filterMinutes);
}
// The colour number of every tile as it is shown now. With the filter on, the tiles whose value is not below the chosen
// time (and those without a connection) get one more number, the grey at the end of shownColours.
let filteredFor = null;
function filteredTiles() {
  const within = filterInForce();
  if (!within) return colouredTiles;
  if (filteredFor && filteredFor.values === tileValues && filteredFor.within === within) return filteredFor.numbers;
  const numbers = new Uint8Array(colouredTiles.length), beyond = ALL_COLOURS.length;
  for (let tile = 0; tile < numbers.length; tile++) numbers[tile] = tileValues[tile] < within || colouredTiles[tile] === NOT_YET_NUMBER ? colouredTiles[tile] : beyond;
  filteredFor = { values: tileValues, within, numbers };
  return numbers;
}
// The colours behind the numbers: the scale, "> 24 h", the grey beyond the filter, "not calculated yet", the steps of fairness and of a comparison.
const SHOWN_COLOURS = [...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...FAIRNESS_COLOURS, ...COMPARE_COLOURS];
function shownColours() { return SHOWN_COLOURS; }
const timeText = (minutes) => (minutes >= 60 && minutes % 60 === 0 ? minutes / 60 + " h" : minutesText(minutes));
// While the map moves: at most once per frame, and with a pause twice as long as the last painting took.
let movingPaintScheduled = false;
function drawWhileMoving() {
  if (movingPaintScheduled) return;
  movingPaintScheduled = true;
  requestAnimationFrame(() => { movingPaintScheduled = false; if (performance.now() - lastPaintEnd >= 2 * lastPaintMilliseconds) drawHexagons(false, true); });
}

// ---------------------------------------------------------------------------------------------------------------------
// Legend, status, calculation list

// The sentence and the scale that belong to "Short and fair" and "Fairness %".
function renderAcrossLegend() {
  const sentence = element("acrossSentence"), box = element("fairnessScale"), text = FAIRNESS_SENTENCES[acrossShown()] || "", isFairness = Boolean(fairnessValues);
  document.body.classList.toggle("showsFairness", isFairness);
  sentence.hidden = !text; sentence.textContent = text; box.hidden = !isFairness;
  if (!isFairness || box.childElementCount) return;
  const fields = (colours) => "<div class=\"legendBar\">" + colours.map((colour) => "<span style=\"background:" + colour + "\"></span>").join("") + "</div>";
  box.innerHTML = "<div class=\"fairnessSteps\"><div class=\"compareWords\"><span>unequal</span><span>equally long</span></div>" + fields(FAIRNESS_COLOURS) + "<div class=\"legendEnds\" style=\"justify-content:space-evenly\">" + FAIRNESS_BORDERS.map((border) => "<span>" + border + "%</span>").join("") +
    "</div></div><div class=\"fairnessNone\"><div class=\"compareWords\"><span>" + settings.noConnectionLabel + "</span></div>" + fields([NO_CONNECTION_COLOUR]) + "</div>";
}
// The page's own names of dayparts are written small within a line; a visitor's names stay as they are.
const nameInSentence = (name) => (DEFAULT_DAYPARTS.some((daypart) => daypart.name === name) ? name.toLowerCase() : name);
function renderLegend() {
  renderFilter();
  const title = element("legendTitle"), scale = element("legendScale"), note = element("legendNote");
  const daypartText = state.activeDaypart < 0 ? (nightIsApart() ? "except nights" : "all hours") : nameInSentence(state.dayparts[state.activeDaypart].name);
  renderCompareLegend();
  renderAcrossLegend();
  // Before the first place the heading says what the map is about.
  title.textContent = !state.places.length ? "Travel times by public transport" : (isComparing() ? (longestShown() ? "Longest trip compared with " : "Compared with ") + here.name + " (" + minutesText(hereValue()) + ")" : (longestShown() ? "Longest trip " + (state.direction === "to" ? "to" : "from") : state.direction === "to" ? "To" : "From") + " your places") + ", " + kindLabel(state.kindOfDay) + ", " + daypartText + ticketText(state.ticketMode).replace(" · ", ", ");
  if (state.places.length && (acrossShown() === "fair" || acrossShown() === "fairness")) title.textContent = (acrossShown() === "fair" ? "Short and fair, " : "Fairness, ") + title.textContent[0].toLowerCase() + title.textContent.slice(1);
  // The scale is fixed, so it is drawn once: one bar per range with its shades, the end values underneath.
  if (!scale.childElementCount) {
    for (const range of [...COLOUR_RANGES, { name: "beyond", label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }]) {
      const part = document.createElement("div"); part.className = "legendRange"; part.dataset.range = range.name;
      const bar = document.createElement("div"); bar.className = "legendBar";
      for (const colour of range.colours) { const field = document.createElement("span"); field.style.background = colour; bar.append(field); }
      const ends = document.createElement("div"); ends.className = "legendEnds";
      // Only the borders between the fields; the label above already names the ends.
      ends.style.justifyContent = "space-evenly"; ends.innerHTML = range.borders.map((border) => "<span>" + (border < 60 ? border : border / 60) + "</span>").join("");
      const label = document.createElement("div"); label.className = "legendRangeLabel"; label.textContent = range.label;
      part.append(label, bar, ends); scale.append(part);
    }
  }
  const wanted = wantedJobs().length, grey = element("legendGrey"), isApart = placesAreApart(), swatch = "<span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> ";
  // What the grey of countries that nothing joins to the places means: a line of its own, in view on a phone too.
  grey.innerHTML = isApart ? "<b>" + APART_TEXT + "</b>" : swatch + "not connected yet.";
  grey.hidden = !isApart && !(tileValues && !homePreviewShown() && rangesApart().length);
  if (isApart) { note.textContent = ""; return; }
  if (!tileValues) {
    note.textContent = !state.places.length ? "Choose a place to colour the map. " : !wanted ? (heldBack ? "Not calculated: see the note under Places." : "Every place has weight 0.") : !shares ? "No hour counts: give a daypart hours and a weight." : "Calculating…";
    if (!state.places.length) note.innerHTML = "Choose a place to colour the map. <span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> the tiles, without travel times yet.";
    if (pictureOfLastVisit()) note.textContent = (lastPicture.isRecent ? "These are the colours from a moment ago." : "These are the colours of your last visit.") + " The travel times behind them follow in a moment.";
    if (note.textContent === "Calculating…") note.innerHTML = "Calculating… <span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> not calculated yet.";
    return;
  }
  const parts = [nightCounts() ? "Average travel time from door to door, with walking and waiting, nights included. A journey by day is often shorter." : "Average travel time from door to door, with walking and waiting."];
  if (fairnessValues) parts[0] = "Fairness compares the average travel times of the places, from door to door.";
  if (longestShown()) parts.unshift("Each tile shows the time of whoever travels longest.");
  if (filterInForce()) parts.unshift("<b>Within " + timeText(filterInForce()) + ".</b> <span class=\"swatch\" style=\"background:" + settings.filterRestColour + "\"></span> everything beyond.");
  if (homePreviewShown()) parts.push("Germany shows the ready-made result, which leaves out trips through " + (isEverywhere() ? "other countries" : countryNames(countries.keys)) + "; the values with them are being calculated. <span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> not calculated yet.");
  if (countedJobs.length < wanted) parts.push("So far " + countedJobs.length + " of " + wanted + " places are in.");
  note.innerHTML = parts.join(" ");
}

function renderStatus() {
  const line = element("statusLine"), fill = element("progressFill"), bar = element("progressBar");
  const calculationState = calculations ? calculations.state : null;
  let text = loadingText, fraction = loadingText ? loadingShare : null, busy = Boolean(loadingText);
  if (!loadingText && calculationState) {
    const wanted = wantedJobs().length, running = calculationState.running && !calculationState.running.background ? calculationState.running : null;      // the background is told about under Places, quietly
    if (calculationState.failure) text = isDownloadFailure(calculationState.failure) ? "Stopped: no connection" : "Stopped: " + calculationState.failure;
    else if (running && running.finer) {
      text = "Smaller tiles for " + countryNames(refinement ? refinement.keys : []) + " · " + calculations.finerOpenCount() + (calculations.finerOpenCount() === 1 ? " calculation" : " calculations") + " left"; busy = true;
    } else if (running) {
      // Two places on one tile share a calculation, so there can be fewer calculations than places.
      const open = calculations.openCount(); batchTotal = Math.max(batchTotal, open);
      const total = batchTotal, number = total - open + 1, share = running.step === "tiles" ? 0.7 + 0.3 * running.fraction : 0.35;
      // Several calculations can run side by side: the rest is then done that many times sooner, and the line says how many run.
      const sideBySide = Math.max(1, calculationState.runningCount);
      const recent = calculationState.finished.slice(0, 5), secondsLeft = recent.length ? (total - number + 1 - share) * recent.reduce((sum, done) => sum + done.seconds, 0) / recent.length / sideBySide : 0;
      text = "Calculating " + number + " of " + total + (total > settings.placesNamedPerTile && recent.length ? " · " + (secondsLeft < 50 ? "under a minute" : "about " + Math.round(secondsLeft / 60) + " min") + " left · " : ": ") +
        (sideBySide > 1 ? sideBySide + " at a time" : arrow(running.direction) + " " + running.name + (running.step === "tiles" ? " · tiles " + Math.round(running.fraction * 100) + "%" : " · searching the timetable"));
      fraction = (number - 1 + share) / total; busy = true;
    } else if (combiningText) { text = combiningText + "…"; busy = true; }
    else if (heldBack) text = state.places.length + " places · not calculated (see the note under Places)";
    else if (calculationState.loadingText && calculations.openCount() > 0) { text = calculationState.loadingText + " (" + kindLabel(state.kindOfDay) + ticketText(state.ticketMode) + ")…"; busy = true; }
    else if (!state.places.length) text = "Search or tap the map to choose a place";
    else text = (state.direction === "to" ? "To " : "From ") + (wanted < state.places.length ? wanted + " of " : "") + state.places.length + (state.places.length === 1 ? " place" : " places") + (wanted < state.places.length ? " (the others have weight 0)" : "") + ", " + kindLabel(state.kindOfDay) + ticketText(state.ticketMode).replace(" · ", ", ");
  }
  line.textContent = text;
  bar.classList.toggle("busy", busy); bar.classList.toggle("unknown", busy && fraction === null);
  fill.style.width = fraction === null ? "" : Math.round(fraction * 100) + "%";
  document.body.dataset.busy = busy ? "yes" : "no";
  if (!loadingText) announceStatus(text, busy);
}

// For screen readers: what has changed, once, not every step of a calculation.
let announced = "";
function announce(text) { if (text && text !== announced) element("announcer").textContent = announced = text; }
function announceStatus(text, busy) { announce(busy ? "Calculating" : text); }

function renderCalculations() {
  const calculationState = calculations.state, now = element("calculationNow"), list = element("calculationList"), failure = element("failureNote");
  failure.hidden = !calculationState.failure; failure.textContent = calculationState.failure ? (isDownloadFailure(calculationState.failure) ? "No connection." : calculationState.failure) + " Changing a place or a switch tries again." : "";
  const running = calculationState.running;
  now.textContent = running ? (running.background ? "In the background: " : "Running: ") + arrow(running.direction) + " " + running.name + (calculationState.runningCount > 1 ? " and " + (calculationState.runningCount - 1) + " more side by side" : "") + ", " + kindLabel(running.kindOfDay) + ticketText(running.ticketMode) + " · " + calculationState.waiting + " waiting"
    : calculationState.loadingText ? calculationState.loadingText + "…" : calculationState.finished.length ? "" : "Nothing calculated yet. One calculation covers one place, one direction, one kind of day and one of \"all connections\" or \"D-Ticket only\".";
  list.textContent = "";
  for (const done of calculationState.finished) {
    const row = document.createElement("div"); row.className = "calculationRow";
    const name = document.createElement("span"); name.textContent = arrow(done.direction) + " " + done.name + " · " + kindLabel(done.kindOfDay) + ticketText(done.ticketMode);
    const time = document.createElement("span"); time.className = "seconds";
    time.textContent = done.seconds.toFixed(1) + " s";
    time.title = "search " + done.searchSeconds.toFixed(1) + " s, tiles " + done.tilesSeconds.toFixed(1) + " s" + (done.loadSeconds ? ", loading the timetable before it " + done.loadSeconds.toFixed(1) + " s" : "") + ", engine memory " + done.memoryMegabytes + " MB";
    const detail = document.createElement("div"); detail.className = "calculationDetail";
    detail.textContent = "search " + done.searchSeconds.toFixed(1) + " s + tiles " + done.tilesSeconds.toFixed(1) + " s" + (done.loadSeconds ? " · loading before it " + done.loadSeconds.toFixed(1) + " s" : "") + " · " + done.memoryMegabytes + " MB";
    row.append(name, time, detail); list.append(row);
  }
  element("engineNote").textContent = calculationState.engine ? "Timetable in memory: " + kindLabel(calculationState.engine.kindOfDay) + ticketText(calculationState.engine.ticketMode) + ", " + (calculationState.engine.count > 1 ? calculationState.engine.count + " times " : "") + calculationState.engine.memoryMegabytes + " MB. It is released when another kind of day or the other ticket setting is needed, or after a pause."
    : calculationState.finished.length ? "The timetable has been released from memory; the results stay." : "";
}

// ---------------------------------------------------------------------------------------------------------------------
// Places

function renderPlaces() {
  renderTicketSwitch();
  const list = element("placesList"); list.textContent = "";
  state.places.forEach((place, index) => {
    const row = document.createElement("div"); row.className = "placeRow";
    const badge = document.createElement("span"); badge.className = "placeBadge"; badge.textContent = String(index + 1);
    const name = document.createElement("input"); name.type = "text"; name.value = place.name; name.title = "Name"; name.setAttribute("aria-label", "Name of place " + (index + 1));
    name.oninput = () => { place.name = name.value.slice(0, 80) || "Place"; persist(); renderMarkers(); renderLists(); updatePreparation(); };
    name.onchange = () => { renderSelection(); };
    const weight = document.createElement("input"); weight.type = "number"; weight.min = "0"; weight.step = "0.5"; weight.value = String(place.weight); weight.title = "Weight"; weight.setAttribute("aria-label", "Weight of place " + (index + 1));
    weight.oninput = () => { place.weight = Math.max(0, Number(weight.value) || 0); persist(); foregroundComplete = false; updatePreparation(); refreshValuesSoon(); renderLists(); };
    const show = document.createElement("button"); show.type = "button"; show.textContent = "⌖"; show.title = "Show on the map"; show.setAttribute("aria-label", "Show place " + (index + 1) + " on the map");
    show.onclick = () => mapView.showPoint(tiles.latitudeE7[place.tile] / 1e7, tiles.longitudeE7[place.tile] / 1e7);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "✕"; remove.title = "Remove"; remove.setAttribute("aria-label", "Remove place " + (index + 1));
    remove.onclick = () => { state.places.splice(index, 1); placesChanged(); };
    row.append(badge, name, weight, show, remove); list.append(row);
  });
  const placeCount = wantedJobs().length, takesLong = placeCount >= settings.placesThatTakeAWhile;
  const manyNote = calculations && placeCount > calculations.resultsKeptInMemory ? (takesLong ? " With this many places the first calculation takes a while" + (calculations.isPhone ? ", on a phone several minutes; keep the page open" : "") + "." : "") + (isSeveralOn(wantedJobs().length) ? "" : " Only their combined result is kept, so a tile does not name the single places, and changing the weight of a place or removing it can mean calculating that one place again.") : "";
  // A list of the site whose ready-made result for this view is not on the site (yet): it is calculated here, and says so.
  const shownList = calculations && tiles && prestoredLists.length ? currentList() : null;
  const notYetNote = shownList && !shownList.own && !readyMadeForGermany(targetOfPlaces()) && !(store && store.has(sumNameOf(signatureOf([...targetOfPlaces()].map(([key, entry]) => [key, entry.weight])))))
    ? " The ready-made result of this list for this view is not on the site yet, so it is calculated here for now, which takes longer." : "";
  element("placesHint").textContent = placesAreApart() ? APART_TEXT : state.places.length ? "Places stay in this browser only." + notYetNote + manyNote
    : "Search above or tap the map to pick a tile, then add it as a place, or load a list. The map then shows for every tile of " + areaText() + " the travel time to your places, or from them.";
  element("weightsHint").hidden = !state.places.length;
  const held = element("heldBackNote"); held.hidden = !heldBack;
  renderAwayNote();
}

// ---------------------------------------------------------------------------------------------------------------------
// Lists of places: prestored ones from lists.json, and the visitor's own, kept in this browser only.

const listSignatureOf = (places) => JSON.stringify(places.map((place) => [place.identifierText, place.name, place.weight]));
// The list whose places, names and weights are exactly the current ones: { own, index }, or null.
function currentList() {
  const signature = listSignatureOf(state.places);
  let index = state.ownLists.findIndex((list) => listSignatureOf(list.places) === signature);
  if (index >= 0) return { own: true, index };
  index = prestoredLists.findIndex((list) => listSignatureOf(list.places) === signature);
  return index >= 0 ? { own: false, index } : null;
}
function renderLists() {
  const select = element("listSelect"), current = currentList();
  select.textContent = "";
  const option = (parent, value, label) => { const item = document.createElement("option"); item.value = value; item.textContent = label; parent.append(item); };
  option(select, "", "Load a list…");
  for (const [own, label, lists] of [[false, "Prestored", prestoredLists], [true, "Your lists (in this browser only)", state.ownLists]]) {
    if (!lists.length) continue;
    const group = document.createElement("optgroup"); group.label = label;
    lists.forEach((list, index) => option(group, (own ? "own-" : "prestored-") + index, list.name + " (" + list.places.length + ")"));
    select.append(group);
  }
  element("listLink").hidden = !(current && !current.own);
  followAddress();
  select.value = current ? (current.own ? "own-" : "prestored-") + current.index : "";
  element("listSave").disabled = !state.places.length; element("placesClear").disabled = !state.places.length && !state.awayPlaces.length;
  element("listRename").hidden = element("listDelete").hidden = !(current && current.own);
  // A loaded list is most often a group of people looking for a place to meet: they travel from their places to the tile.
  element("meetingHint").hidden = !(current && state.places.length > 1 && state.direction === "to");
}
function renderStoredNote() {
  const usage = store ? store.usage() : null;
  element("storedText").textContent = !store ? "This browser keeps no results between visits (its storage is switched off or not available)."
    : usage.count ? "Kept in this browser for your next visit: " + usage.count + (usage.count === 1 ? " result, " : " results, ") + Math.max(1, Math.round(usage.bytes / 1e6)) + " MB. They never leave this device." : "Results are kept in this browser for your next visit; none is kept yet.";
  element("storedDelete").hidden = !(usage && usage.count);
}
// ---------------------------------------------------------------------------------------------------------------------
// Direct links to the ready-made lists. The list and the view travel in the part of the address after "#", which the
// browser never sends to a server: #list=esn-east&direction=to&day=saturday&ticket=deutschlandticket&daypart=morning.
// Only "list" is needed; a part left out means the page's standard (from the places, weekday, all connections, whole day).

const linkNameFromListName = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
// The name a list has in links: the short one from settings.js if there is one, else its own name in small letters with hyphens.
function linkNameOf(list) {
  const short = Object.keys(settings.listLinkNames).find((linkName) => settings.listLinkNames[linkName] === list.name);
  return short || linkNameFromListName(list.name);
}
const listOfLinkName = (linkName) => prestoredLists.find((list) => linkNameOf(list) === linkName || linkNameFromListName(list.name) === linkName) || null;
// A daypart travels only when it is one of the page's standard ones, unchanged: its name then means the same hours to everyone.
function standardDaypartName(daypart) {
  const standard = daypart && DEFAULT_DAYPARTS.find((candidate) => candidate.name === daypart.name);
  return standard && standard.weight === daypart.weight && standard.hours.join() === daypart.hours.join() ? standard.name.toLowerCase() : "";
}
// The address part for what is shown now: "#list=…" while a ready-made list is loaded unchanged, else "".
let keysOfNextStart = null;
const countryKeysForLink = () => isEverywhere() ? [] : keysOfNextStart || (countries ? countries.keys : []);
function linkFragment() {
  const current = tiles && prestoredLists.length ? currentList() : null;
  if (!current || current.own) return "";
  const parts = ["list=" + linkNameOf(prestoredLists[current.index])];
  if (state.direction !== DIRECTIONS[0].key) parts.push("direction=" + state.direction);
  if (state.kindOfDay !== KINDS_OF_DAY[0].key) parts.push("day=" + state.kindOfDay);
  if (state.ticketMode !== TICKET_MODES[0].key) parts.push("ticket=" + state.ticketMode);
  const daypart = standardDaypartName(state.dayparts[state.activeDaypart]);
  if (daypart) parts.push("daypart=" + daypart);
  if (countryKeysForLink().length) parts.push("countries=" + countryKeysForLink().join(","));
  return "#" + parts.join("&");
}
// Which tile set this visit uses. The page's own is the mixed one. A device short of memory gets the coarse tiles:
// one whose browser reports little memory, and one that closed the page while it loaded or calculated with the mixed
// set (the mark below is then still there at the next start), so that nobody is caught in a page that keeps reloading.
const FINE_BUSY_MARK = settings.storageKey + "-fine-tiles-busy", COARSE_SINCE = settings.storageKey + "-coarse-tiles-since", FINE_WANTED = settings.storageKey + "-fine-tiles-wanted";
let tileSetOfVisit = "mixed", coarseReason = "";  // coarseReason: "closed" or "memory" when the page chose the coarse tiles
function chooseTileSet() {
  coarseReason = "";
  try {
    if (sessionStorage.getItem(FINE_BUSY_MARK)) { sessionStorage.removeItem(FINE_BUSY_MARK); localStorage.setItem(COARSE_SINCE, String(Date.now())); localStorage.removeItem(FINE_WANTED); }
    const since = Number(localStorage.getItem(COARSE_SINCE));
    if (since && Date.now() - since < settings.coarseTilesKeptDays * 86400000) { coarseReason = "closed"; return "coarse"; }
    if (navigator.deviceMemory && navigator.deviceMemory <= settings.coarseTilesUpToGigabytes && localStorage.getItem(FINE_WANTED) !== "yes") { coarseReason = "memory"; return "coarse"; }
  } catch (error) { /* no storage: the mixed tiles */ }
  return "mixed";
}
// ---- the other countries ----
const countryNames = (keys) => { const names = keys.map((key) => (countryIndex && countryIndex.countries[key] ? countryIndex.countries[key].name : key[0].toUpperCase() + key.slice(1).replace(/-/g, " "))); return names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names.join(""); };
const areaText = () => (isEverywhere() ? "this map" : countries ? countryNames(countries.keys).replace(/^/, countries.keys.length > 1 ? "Germany, " : "Germany and ") : "Germany");
// The country a tile lies in, by name.
const countryNameOfTile = (tile) => { const part = countries ? partOfTile(countries, tiles.homeCount, tile) : null; return part ? countryNames([part.key]) : "Germany"; };
// A page left open past the last day of a country: it goes from the list, and a page that uses it starts again without it.
function lookForExpiredCountries() {
  if (!countryIndex || keysOfNextStart || !takeOutExpired(countryIndex).length) return;
  const inUse = countries ? countries.keys : [], left = inUse.filter((key) => countryIndex.countries[key]);
  if (left.length < inUse.length) switchCountries(left); else renderCountries();
}
const expiredText = () => { const texts = Object.values((countryIndex && countryIndex.expired) || {}).map((country) => " " + country.name.replace(/^./, (letter) => letter.toUpperCase()) + " is not shown any more: its timetable could be used until " + dateText(Number(country.shownUntil.replaceAll("-", ""))) + "."); return texts.join(""); };
const countriesAreFine = () => tileSetOfVisit === "mixed" && !isPhoneDevice();
// The download of a country with its additional sets: with the large tiles, and with the small ones too where the device uses them.
const downloadText = (key) => { const bytes = { coarse: 0, fine: 0 }; for (const { download_bytes } of [countryIndex.countries[key], ...countryIndex.sets.filter((set) => set.country === key)]) { bytes.coarse += download_bytes.coarse; bytes.fine += download_bytes.fine; } return (bytes.coarse / 1e6).toFixed(1) + (countriesAreFine() ? "–" + (bytes.fine / 1e6).toFixed(1) : "") + " MB"; };
const keysInText = (text) => String(text || "").toLowerCase().split(",").map((key) => key.trim()).filter((key) => /^[a-z-]+$/.test(key));
const lackingKeysOf = (linked) => keysInText(linked.get("countries")).filter((key) => countryIndex && countryIndex.countries[key] && !(countries && countries.keys.includes(key)));
// What this device can hold, in megabytes of memory for the whole page; more once its visitor has agreed to more.
function megabyteLimit() {
  const own = isPhoneDevice() ? (navigator.deviceMemory ? settings.countriesUpToMegabytesOnPhones : settings.countriesUpToMegabytesOnPhonesWithoutMemoryFigure) : navigator.deviceMemory >= settings.allCountriesFromGigabytes ? Infinity : navigator.deviceMemory > 8 ? settings.countriesUpToMegabytesFrom16Gigabytes : settings.countriesUpToMegabytes;
  return Math.max(own, agreedMegabytes());
}
// What the page says before it uses countries that together probably need more memory than this device has, or "" when they fit.
function memoryWarning(keys, advice) {
  const megabytes = expectedMegabytes(countryIndex, keys);
  return megabytes > megabyteLimit() ? "Germany with " + countryNames(keys) + " needs about " + (megabytes / 1000).toFixed(1) + " GB of memory. That may be too much for this device, and the browser would then close the page." + advice : "";
}
// Starts the page again with these countries. point: { latitude, longitude, name } to select then. hash: an address part to keep as it is.
// fromList: switched in the list of countries, where a warning then stands. goAhead: the visitor has read the warning.
// withoutSets: the additional sets to leave out for the next visit.
function switchCountries(keys, point, hash, { fromList, goAhead, withoutSets = [] } = {}) {
  const planned = describeCountries(countryIndex, keys, manifest, countriesAreFine());
  if (planned && !planned.fitsEngine) { showFinderNote(countryNames(planned.keys) + " together with Germany have more trips a day than this page can hold. Switch another country off first.", true); renderCountries(); return; }
  // Memory: a clear sentence before the start rather than a page that the browser closes.
  const inUse = countries ? countries.keys : [], isMore = Boolean(planned) && planned.keys.some((key) => !inUse.includes(key));
  const text = isMore && !goAhead && !(isEverywhere() && holdsAllCountries()) ? memoryWarning(planned.keys, inUse.length && !isEverywhere() ? " Better switch another country off first." : "") : "";
  if (goAhead && planned) keepAgreedMegabytes(expectedMegabytes(countryIndex, planned.keys));
  if (text) {
    renderCountries();
    showNote(element(fromList ? "countriesWarning" : "finderNote"), text, { label: isEverywhere() ? "Load anyway" : "Switch on anyway", run: () => switchCountries(keys, point, hash, { goAhead: true }) });
    if (fromList) element("countriesWarning").scrollIntoView({ block: "nearest" });
    return;
  }
  const centre = mapView.centre(), selected = point || (state.selection ? { latitude: tiles.latitudeE7[state.selection.tile] / 1e7, longitude: tiles.longitudeE7[state.selection.tile] / 1e7, name: state.selection.named ? state.selection.name : "" } : null);
  keysOfNextStart = planned ? planned.keys : [];
  // A place that stands where the country is no longer loaded is kept and comes back with the country (restore).
  persist(); if (!(isEverywhere() && holdsAllCountries())) keepCountryChoice(keysOfNextStart);
  keepForNextStart({ keys: keysOfNextStart, withoutSets, centre, zoom: mapView.map.getZoom(), selection: selected, panelIsOpen: !element("panel").classList.contains("collapsed") });
  if (hash) { try { history.replaceState(null, "", location.pathname + location.search + hash); } catch (error) { /* the address stays */ } }
  markFineBusy(false); markCountriesBusy([], false);
  location.reload();
}
// Additional sets (countries.js): timetables of a country under a licence of their own. Without one that does not load the
// country goes on, and the page says so. When it fails in a worker, the page starts again without it, as for another choice of countries.
const setsInUse = () => (countries ? countries.sets.map((set) => countryIndex.sets.find((described) => described.key === set.key)) : []);
function sayWhichSetsAreMissing() {
  const missing = countryIndex && countries ? countryIndex.sets.filter((set) => countryIndex.setsLeftOut.has(set.key) && countries.keys.includes(set.country)) : [];
  if (missing.length) showFinderNote("The timetables of " + missing.map((set) => set.name + " (" + countryNames([set.country]) + ")").join(" and ") + " could not be loaded, so trips with them are missing and times there can be too long.", true, { label: "Try again", run: () => switchCountries(countries.keys, null, "", { goAhead: true }) });
}
let isLeavingOutSet = false;
function startWithoutSet(key) {
  if (isLeavingOutSet) return;
  isLeavingOutSet = true;
  switchCountries(countries.keys, null, "", { goAhead: true, withoutSets: [...countryIndex.setsLeftOut, key] });
}
// "the Netherlands" stands under N.
const byName = (one, other) => { const [first, second] = [one, other].map((key) => countryIndex.countries[key].name.replace(/^the /, "")); return first.localeCompare(second, "en"); };
const countriesByName = () => Object.keys(countryIndex.countries).sort(byName);
// Whose hours the page shows: every one is Central European Time. Said where the hours are chosen, as soon as a country with
// another clock is on. hoursAhead: how far the clock of a country is ahead of that time on the days used.
const hoursAhead = (key) => { const hourIn = (timeZone) => Number(new Intl.DateTimeFormat("en", { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date("2027-01-07T12:00:00Z"))); try { return hourIn(countryIndex.countries[key].time_zone) - hourIn("Europe/Berlin"); } catch (error) { return 0; } };
function renderClockNote() {
  const keys = countries ? countries.keys.slice().sort(byName) : [], note = element("clockNote");
  const groups = [1, -1].map((ahead) => { const names = keys.filter((key) => hoursAhead(key) === ahead); return names.length ? "in " + countryNames(names) + " clocks are an hour " + (ahead > 0 ? "ahead" : "behind") : ""; }).filter(Boolean);
  note.hidden = !groups.length;
  note.textContent = groups.length ? "All hours are Central European Time; " + groups.join(", ") + "." : "";
}
function renderCountries() {
  const offered = countryIndex ? countriesByName() : [], apart = countryIndex ? countriesApart(countryIndex).sort(byName) : [], rows = element("countryRows");
  element("countriesSection").hidden = !offered.length && !countriesClosed.length && !expiredText();
  showNote(element("countriesWarning"), "");
  rows.textContent = "";
  renderClockNote();
  if (isEverywhere()) { renderCoverage(); renderAwayNote(); return; }
  for (const key of offered) {
    const row = document.createElement("label"), box = document.createElement("input"), text = document.createElement("span"), size = document.createElement("span");
    row.className = "countryRow"; box.type = "checkbox"; box.checked = Boolean(countries && countries.keys.includes(key)); box.dataset.country = key;
    text.textContent = countryIndex.countries[key].name.replace(/^./, (letter) => letter.toUpperCase()); size.className = "quietText"; size.textContent = downloadText(key);
    box.onchange = () => { const inUse = countries ? countries.keys : []; switchCountries(box.checked ? [...inUse, key] : withoutCountry(countryIndex, inUse, key), null, "", { fromList: true }); };
    row.append(box, text, size); rows.append(row);
  }
  element("countriesNote").textContent = (countriesClosed.length ? "This device closed the page while it worked with " + countryNames(countriesClosed) + ", probably because its memory ran out. The page now runs with Germany alone. " : "") +
    (offered.length ? "Germany is always loaded. With another country the page starts again, trips and walks cross the border, and results are calculated afresh with it; that takes more memory and time." + (offered.some((key) => withCountriesBetween(countryIndex, [key]).length > 1) ? " A country without a border to Germany brings those in between along, and goes when they are switched off." : "") + (countries && !countriesAreFine() ? " On this device tiles outside Germany are about 800 m apart everywhere." : countries ? " A country without a place of yours has tiles about 800 m apart until you zoom in or add one." : "") : "") +
    (apart.length ? " " + countryNames(apart).replace(/^./, (letter) => letter.toUpperCase()) + (countryNames(apart).includes(" and ") ? " are" : " is") + " not connected with the other countries yet." : "") + expiredText();
  renderAwayNote();
}
// ---- every country is on, none has a switch ----
// The loading behind it is a stand-in: the page starts with all countries on a computer, and on a device with less memory
// with those that hold a place or lie near one (keysNearby); another one follows with one tap. The view asks for nothing but the state
// of each country: "waiting", "ready" (tiles loaded) or "drawn" (on the map). Another way of loading only has to call
// setCountryState.
const isEverywhere = () => trialChoice("everywhere") === "on";
const HOME_KEY = "germany";
let overview = null;
const countryStates = {};
function setCountryState(keys, countryState) {
  for (const key of keys) countryStates[key] = countryState;
  if (overview) mapView.showOverview(overview, countryStates);
}
const canHoldAllCountries = () => tileSetOfVisit === "mixed" && !isPhoneDevice() && navigator.deviceMemory >= settings.allCountriesFromGigabytes;
const holdsAllCountries = () => canHoldAllCountries() && !countriesClosed.length && !countriesSwitchedOff;
const nameWithCapital = (key) => (key === HOME_KEY ? "Germany" : countryNames([key]).replace(/^the /, "The "));
const keyOfTile = (tile) => (partOfTile(countries, tiles.homeCount, tile) || { key: HOME_KEY }).key;
// Loading, told as countries that are there; no country stands out.
function renderLoadedCount(readyCount, wantedCount) { loadingText = "Loading the map" + (wantedCount > 1 ? " · " + readyCount + " of " + wantedCount + " countries" : "…"); loadingShare = wantedCount > 1 ? readyCount / wantedCount : null; renderStatus(); }
function renderCoverage() {
  const box = element("coverage"), all = countryIndex ? [HOME_KEY, ...Object.keys(countryIndex.countries)].sort((one, other) => nameWithCapital(one).replace(/^The /, "").localeCompare(nameWithCapital(other).replace(/^The /, ""), "en")) : [];
  element("countriesNote").textContent = ""; box.hidden = !all.length;
  if (!all.length) return;
  const wasOpen = Boolean(box.querySelector("details[open]")), withGaps = all.filter((key) => KNOWN_GAPS[key]), whole = all.filter((key) => !KNOWN_GAPS[key]), apart = all.filter((key) => key !== HOME_KEY && countriesApart(countryIndex).includes(key));
  const list = (keys) => keys.map(nameWithCapital).map(escapeText).join(", "), isPartial = !holdsAllCountries();
  box.innerHTML = "<details" + (wasOpen ? " open" : "") + "><summary>" + all.length + " countries, " + withGaps.length + " of them with gaps in the timetables</summary>" +
    "<p><b>No known gaps:</b> " + list(whole) + ".</p><p><b>With gaps</b>, so real journeys can be shorter:</p><ul>" + withGaps.map((key) => "<li><b>" + escapeText(nameWithCapital(key)) + ":</b> " + escapeText(KNOWN_GAPS[key]) + "</li>").join("") + "</ul>" +
    (apart.length ? "<p><b>No journeys across the border yet:</b> " + list(apart) + ".</p>" : "") + "<p>Other countries are not on the map yet.</p></details>" +
    (isPartial ? "<p>" + (canHoldAllCountries() ? "Only" : "To spare this device's memory, only") + " countries with a place or near one are loaded. Tap another to load it." + (canHoldAllCountries() ? " <button id=\"loadAll\" type=\"button\" class=\"quiet\">Load all countries</button>" : "") + "</p>" : "");
  if (element("loadAll")) element("loadAll").onclick = () => { forgetCountryChoice(); location.reload(); };
}
// "D-Ticket only" shows when a place lies where the ticket counts, and stays while it is switched on.
function renderTicketSwitch() {
  element("ticketSwitch").hidden = isEverywhere() && state.ticketMode === TICKET_MODES[0].key && !(tiles && state.places.some((place) => place.weight > 0 && TICKET_COUNTRIES.includes(keyOfTile(place.tile))));
}
const gapLineOf = (tile) => { const key = isEverywhere() ? keyOfTile(tile) : ""; return KNOWN_GAPS[key] ? "<span class=\"quietText\">" + escapeText(nameWithCapital(key) + ": " + KNOWN_GAPS[key]) + "</span>" : ""; };
// The countries that hold a place now, and one more: what a device short of memory loads next.
const keysWithPlacesAnd = (more) => [...new Set([...state.places.map((place) => keyOfTile(place.tile)).filter((key) => key !== HOME_KEY), ...more])];
// Those loaded already stay, unless the memory is too small for all: then those without a place make room.
function keysToLoad(more) { const all = [...new Set([...(countries ? countries.keys : []), ...more])]; return expectedMegabytes(countryIndex, withCountriesBetween(countryIndex, all)) > megabyteLimit() ? keysWithPlacesAnd(more) : all; }
// What the page says before it loads countries for which others have to go, or "" when all stay.
function leavingText(more) {
  if (!countries || !isEverywhere()) return "";
  const stay = withCountriesBetween(countryIndex, keysToLoad(more)), leaving = countries.keys.filter((key) => !stay.includes(key));
  return leaving.length ? "This device's memory does not hold all of them: " + countryNames(leaving) + (leaving.length > 1 || leaving[0] === "netherlands" ? " go" : " goes") + " off the map when " + countryNames(more) + (more.length > 1 || more[0] === "netherlands" ? " are" : " is") + " loaded." : "";
}
// The countries near these points, [latitude, longitude], as far as memory allows: their trips can change the values there.
async function keysNearby(points, keys) {
  if (!points.length || points.length > settings.nearbyUpToPlaces) return [];
  const around = points.flatMap(([latitude, longitude]) => settings.nearbyKilometres.flatMap((distance) => [0, 45, 90, 135, 180, 225, 270, 315].map((degrees) => { const angle = degrees * Math.PI / 180; return [latitude + distance * Math.cos(angle) / 111.2, longitude + distance * Math.sin(angle) / (111.2 * Math.cos(latitude * Math.PI / 180))]; })));
  await loadOutlinesAt(countryIndex, around);
  const found = [];
  for (const key of new Set(around.map(([latitude, longitude]) => countryAt(countryIndex, latitude, longitude)))) if (key && !keys.includes(key) && !found.includes(key) && expectedMegabytes(countryIndex, withCountriesBetween(countryIndex, [...keys, ...found, key])) <= megabyteLimit()) found.push(key);
  return found;
}
// A place near a border whose other side is not loaded: said once, with one tap to load it.
async function offerNearby(place) {
  if (!isEverywhere() || holdsAllCountries() || !countryIndex || state.places.length > settings.nearbyUpToPlaces) return;
  const near = await keysNearby([[tiles.latitudeE7[place.tile] / 1e7, tiles.longitudeE7[place.tile] / 1e7]], countries ? countries.keys : []);
  if (near.length && state.places.includes(place)) showFinderNote(["Trips through " + countryNames(near) + " are not counted yet.", leavingText(near)].filter(Boolean).join(" "), true, { label: "Load " + countryNames(near), run: () => switchCountries(keysToLoad(near)) });
}

// Places that wait because their country is not switched on.
// It comes when the outlines are there that say in which country they lie.
async function renderAwayNote() {
  const away = state.awayPlaces;
  if (away.length) await loadOutlinesAt(countryIndex, away.map((place) => [place.point[0] / 1e7, place.point[1] / 1e7]));
  if (away !== state.awayPlaces) return;                                                       // changed meanwhile: drawn again by whoever changed it
  const note = element("awayNote"), count = state.awayPlaces.length, button = element("awayButton");
  note.hidden = !count;
  if (!count) return;
  const keys = [...new Set(state.awayPlaces.map((place) => countryAt(countryIndex, place.point[0] / 1e7, place.point[1] / 1e7)).filter(Boolean))].filter((key) => !(countries && countries.keys.includes(key)));
  element("awayText").textContent = (count === 1 ? "1 place of this list lies" : count + " places of this list lie") + (keys.length ? " in " + countryNames(keys) + (isEverywhere() ? ", not loaded yet. " : ", which is not switched on. ") + (count === 1 ? "It does" : "They do") + " not count now." : " outside the countries loaded and " + (count === 1 ? "does" : "do") + " not count.") + (keys.length && leavingText(keys) ? " " + leavingText(keys) : "");
  button.hidden = !keys.length; button.textContent = keys.length ? (isEverywhere() ? "Load " : "Switch on ") + countryNames(keys) : "";
  button.onclick = () => switchCountries(isEverywhere() ? keysToLoad(keys) : [...(countries ? countries.keys : []), ...keys]);
}
// Where the search looks: Germany and every country the site offers, switched on or not.
function searchArea() {
  const offered = countryIndex ? Object.values(countryIndex.countries) : [], box = settings.searchBoundingBox.split(",").map(Number);
  for (const { bounds } of offered) { box[0] = Math.min(box[0], bounds[0]); box[1] = Math.min(box[1], bounds[1]); box[2] = Math.max(box[2], bounds[2]); box[3] = Math.max(box[3], bounds[3]); }
  return { countryCodes: ["DE", ...offered.map((country) => country.search_code.toUpperCase())], box: box.join(",") };
}
const isInUse = (latitude, longitude) => tileAt(tiles, latitude, longitude) >= 0;
// The country of a point that the site offers but that is not switched on, or "".
const countryToSwitchOn = (latitude, longitude) => { const key = countryAt(countryIndex, latitude, longitude); return key && !(countries && countries.keys.includes(key)) ? key : ""; };

// The mark that says "this tab is loading or calculating with the mixed tiles right now". It is taken away when the work
// is done and when the page goes out of sight or is left, so only a page closed under the work leaves it behind.
let fineIsBusy = false;
function markFineBusy(isBusy) {
  // With other countries on, they are the first thing to go when the device closes the page; the tiles only after that.
  if (countries) { fineIsBusy = isBusy; markCountriesBusy(countries.keys, isBusy); return; }
  if (tileSetOfVisit !== "mixed") return;
  fineIsBusy = isBusy;
  try { if (isBusy && document.visibilityState !== "hidden") sessionStorage.setItem(FINE_BUSY_MARK, "yes"); else sessionStorage.removeItem(FINE_BUSY_MARK); } catch (error) { /* no session storage */ }
}
function renderCoarseNote() {
  element("coarseNote").hidden = !coarseReason;
  if (!coarseReason) return;
  element("coarseText").textContent = coarseReason === "closed" ? "This device closed the page while it worked with the fine tiles, probably because its memory ran out. The page now uses coarser tiles here: about 800 m apart everywhere, instead of 300 m where people live."
    : "This device reports little memory, so the page uses coarser tiles here: about 800 m apart everywhere, instead of 300 m where people live.";
  element("coarseButton").onclick = () => { try { localStorage.removeItem(COARSE_SINCE); localStorage.setItem(FINE_WANTED, "yes"); } catch (error) { /* no storage */ } location.reload(); };
}
// Trials: things the owner wants to compare before deciding. Each is one entry of TRIALS in settings.js. Their switches
// show when the address carries "trials" (#trials=1, or #list=esn-east&trials=1). What is chosen stands in the address
// (&<key>=<option>) and stays in this browser until "Reset trials". A link changes only the trials it names, so links add up.
// Every choice takes effect at once, also by a link in an open tab; an entry with restarts: true loads the page again.
// Parts that name no trial or option of today change nothing, and "Copy link" never carries any of it.
// trialChoice(key) is what the code that a trial changes asks.
const trial = { on: false, choices: {} }, TRIALS_KEPT = "germany-travel-times-v1-trials";
const isTrialOption = (entry, key) => entry.options.some((option) => option.key === key);
function readTrials() {
  const parts = new URLSearchParams(location.hash.slice(1));
  let kept = trial.choices;
  try { kept = Object.assign({}, kept, JSON.parse(localStorage.getItem(TRIALS_KEPT) || "{}")); } catch (error) { /* no storage: what this page knows */ }
  trial.choices = {};
  for (const entry of TRIALS) trial.choices[entry.key] = parts.has("trials") && isTrialOption(entry, parts.get(entry.key)) ? parts.get(entry.key) : isTrialOption(entry, kept[entry.key]) ? kept[entry.key] : entry.default;
  trial.on = parts.has("trials") || trialsChosen().length > 0;
  keepTrials();
}
const trialsChosen = () => TRIALS.filter((entry) => trial.choices[entry.key] !== entry.default);
function keepTrials() {
  const chosen = Object.fromEntries(trialsChosen().map((entry) => [entry.key, trial.choices[entry.key]]));
  try { if (Object.keys(chosen).length) localStorage.setItem(TRIALS_KEPT, JSON.stringify(chosen)); else localStorage.removeItem(TRIALS_KEPT); } catch (error) { /* no storage */ }
}
const trialChoice = (key) => trial.choices[key];
const trialFragmentPart = () => (trial.on ? "trials=1" + trialsChosen().map((entry) => "&" + entry.key + "=" + trial.choices[entry.key]).join("") : "");
// After a choice, a link or a reset. before: the choices until now. byLink: the address may also name a list or countries;
// it is left alone here, and rewritten by the one who opens those (setUpLists).
function trialsChanged(before, byLink = false) {
  const changed = TRIALS.filter((entry) => trial.choices[entry.key] !== before[entry.key]);
  keepTrials(); if (!byLink) followAddress();
  // While the page loads the address does not follow yet; an older choice in it would win over this one after the reload.
  if (!addressFollows && !byLink) {
    const parts = new URLSearchParams(location.hash.slice(1)); for (const entry of TRIALS) parts.delete(entry.key);
    try { history.replaceState(null, "", location.pathname + location.search + (parts.size ? "#" + parts : "")); } catch (error) { /* the address stays as it is */ }
  }
  // Before everything is loaded there is nothing to repaint yet: the page starts again with the new choice.
  if (changed.some((entry) => entry.restarts) || (changed.length && !searchIsReady)) { location.reload(); return; }
  renderTrials();
  if (!changed.length) return;
  if (changed.some((entry) => entry.key === "drawing")) drawHexagons(true);
  refreshValues(); renderSwitches(); renderLegend(); renderSelection();
}
function chooseTrials(choices) { const before = trial.choices; trial.choices = Object.assign({}, before, choices); trialsChanged(before); }
function tellTrials() {
  const chosen = trialsChosen();
  if (chosen.length) showFinderNote("On trial: " + chosen.map((entry) => entry.label).join(", ") + ".", false, { label: "Show the switches", run: () => {
    element("finderNote").hidden = true;
    if (element("panel").classList.contains("collapsed")) element("panelHeader").click();
    element("trialSection").scrollIntoView();
  } });
}
function renderTrials() {
  const section = element("trialSection"), switches = element("trialSwitches");
  section.hidden = !trial.on || !TRIALS.length;
  switches.textContent = "";
  for (const entry of TRIALS) {
    const label = document.createElement("div"), row = document.createElement("div"), look = document.createElement("div");
    label.className = "trialName"; label.textContent = entry.label; row.className = "segments"; row.dataset.trial = entry.key; row.setAttribute("role", "group"); row.setAttribute("aria-label", entry.label);
    look.className = "note"; look.textContent = entry.look || "";
    renderSwitch(row, entry.options, trial.choices[entry.key], (key) => { chooseTrials({ [entry.key]: key }); focusAgain(element("trialSwitches"), "[data-trial=" + entry.key + "] .on"); });
    switches.append(label, row, look);
  }
  element("trialReset").onclick = () => chooseTrials(Object.fromEntries(TRIALS.map((entry) => [entry.key, entry.default])));
}
// On phones the time filter stands on the map, under the colours: the open panel would hide what it changes.
// There the switches also come first, so that they can be reached while the map stays in view.
const narrowScreen = matchMedia("(max-width: 700px)");
function placePanelParts() {
  const row = document.querySelector(".filterRow"), show = element("showSection"), isNarrow = narrowScreen.matches;
  if (isNarrow) { if (!row.closest("#legend")) element("legendScale").after(row); } else if (!row.closest("#showSection")) show.append(row);
  if (isNarrow !== (element("panelBody").firstElementChild === show)) { if (isNarrow) element("panelBody").prepend(show); else element("placesSection").after(show); }
}
const linkToShownList = () => location.origin + location.pathname + linkFragment();
// The address bar shows the link while a ready-made list is loaded unchanged, and loses it with the first edit.
let addressFollows = false;
const PAGE_TITLE = document.title;
function followAddress() {
  if (!addressFollows) return;
  const listFragment = linkFragment(), current = listFragment ? currentList() : null, trialPart = trialFragmentPart();
  const fragment = trialPart ? (listFragment ? listFragment + "&" : "#") + trialPart : listFragment;
  document.title = (current ? prestoredLists[current.index].name + " \u00b7 " : "") + PAGE_TITLE;      // the tab names the ready-made list that is shown
  try { if (location.hash !== fragment) history.replaceState(null, "", location.pathname + location.search + fragment); } catch (error) { /* the address stays as it is */ }
}
const linkInAddress = () => { const linked = new URLSearchParams(location.hash.slice(1)); return linked.get("list") === null ? null : linked; };
// An address may also name countries only (#countries=luxembourg): it switches them on and leaves everything else as it is.
const countriesInAddress = () => new URLSearchParams(location.hash.slice(1));
// Opens the list an address names, with the view it names. An unknown name leaves everything as it is and says so.
function openLinkedList(linked) {
  const list = listOfLinkName(String(linked.get("list")).toLowerCase());
  if (!list) { showFinderNote("This link names a list this page does not have (“" + String(linked.get("list")).slice(0, 40) + "”). Choose one under “Load a list…”.", true); return false; }
  const isLoaded = listSignatureOf(list.places) === listSignatureOf(state.places);
  if (!isLoaded && state.places.length && !currentList() && !confirm("This link opens “" + list.name + "” (" + list.places.length + " places). Replace your " + state.places.length + " current place" + (state.places.length === 1 ? "" : "s") + "? They are not saved as a list.")) {
    showFinderNote("The link was not opened; your places are as they were."); return false;
  }
  const chosen = (options, value) => (options.some((option) => option.key === value) ? value : options[0].key);
  state.direction = chosen(DIRECTIONS, linked.get("direction")); state.kindOfDay = chosen(KINDS_OF_DAY, linked.get("day")); state.ticketMode = chosen(TICKET_MODES, linked.get("ticket"));
  const daypartName = String(linked.get("daypart") || "").toLowerCase();
  state.activeDaypart = daypartName ? state.dayparts.findIndex((daypart) => standardDaypartName(daypart) === daypartName) : -1;
  if (!isLoaded) { state.awayPlaces = []; state.places = list.places.map((place) => ({ identifierText: place.identifierText, tile: tileOfIdentifierText(tiles, place.identifierText), name: place.name, weight: place.weight })); state.selection = null; }
  return true;
}
async function copyLink() {
  const link = linkToShownList(), button = element("listLink");
  let isCopied = false;
  try { await navigator.clipboard.writeText(link); isCopied = true; } catch (error) { /* no clipboard: the link is shown to copy by hand */ }
  if (!isCopied) { prompt("Copy this link:", link); return; }
  button.textContent = "Link copied"; clearTimeout(copyLink.timer); copyLink.timer = setTimeout(() => { button.textContent = "Copy link"; }, 2500);
}
function loadList(list) {
  const away = list.isAway ? list.places.filter((place) => tileOfKept(place) < 0) : [];
  if (list.isAway) list = { places: list.places.filter((place) => tileOfKept(place) >= 0).map((place) => ({ identifierText: tileIdentifierText(tiles, tileOfKept(place)), name: String(place.name || "Place").slice(0, 80), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 })) };
  state.awayPlaces = away;
  state.places = list.places.map((place) => ({ identifierText: place.identifierText, tile: tileOfIdentifierText(tiles, place.identifierText), name: place.name, weight: place.weight }));
  state.selection = null;
  placesChanged();
  if (state.places.length) mapView.map.fitBounds(placesBounds(), { padding: 40, maxZoom: 9, duration: 0 });
}
function setUpLists() {
  const select = element("listSelect");
  select.onchange = () => {
    const [kind, index] = select.value.split("-"), list = (kind === "own" ? state.ownLists : prestoredLists)[Number(index)];
    if (!list) return;
    if (state.places.length && !currentList() && !confirm("Replace the " + state.places.length + " current place" + (state.places.length === 1 ? "" : "s") + " with \u201c" + list.name + "\u201d (" + list.places.length + " places)? The current ones are not saved as a list.")) { renderLists(); return; }
    loadList(list);
  };
  element("listLink").onclick = copyLink;
  // An address typed or pasted into the open page.
  addEventListener("hashchange", () => { const linked = linkInAddress(), lacking = lackingKeysOf(countriesInAddress()); if (lacking.length) { switchCountries([...(countries ? countries.keys : []), ...lacking], null, location.hash); return; } if (linked && openLinkedList(linked)) { switchesChanged(); renderDayparts(); placesChanged(); mapView.map.fitBounds(placesBounds(), { padding: 40, maxZoom: 9, duration: 0 }); } followAddress(); });
  const askName = (question, suggestion) => { const name = (prompt(question, suggestion) || "").trim().slice(0, 60); return name; };
  // Clearing asks first only when the places would be lost: several of them that are in no list.
  element("placesClear").onclick = () => {
    if (state.places.length > 1 && !currentList() && !confirm("Remove all " + state.places.length + " places?")) return;
    state.places = []; state.awayPlaces = [];
    placesChanged();
  };
  element("listSave").onclick = () => {
    const current = currentList(), name = askName("Save the current " + state.places.length + " places as a list. It is kept in this browser only.\nName of the list:", current && current.own ? state.ownLists[current.index].name : "");
    if (!name) return;
    const places = state.places.map(({ identifierText, name: placeName, weight }) => ({ identifierText, name: placeName, weight })), existing = state.ownLists.findIndex((list) => list.name === name);
    if (existing >= 0 && !confirm("Replace your list \u201c" + name + "\u201d?")) return;
    if (existing >= 0) state.ownLists[existing].places = places; else state.ownLists.push({ name, places });
    persist(); renderLists(); updatePreparation();
  };
  element("listRename").onclick = () => {
    const current = currentList();
    if (!current || !current.own) return;
    const name = askName("New name of the list:", state.ownLists[current.index].name);
    if (!name || state.ownLists.some((list, index) => list.name === name && index !== current.index)) return;
    state.ownLists[current.index].name = name; persist(); renderLists();
  };
  element("listDelete").onclick = () => {
    const current = currentList();
    if (!current || !current.own || !confirm("Delete your list \u201c" + state.ownLists[current.index].name + "\u201d? The places on the map stay.")) return;
    state.ownLists.splice(current.index, 1); persist(); renderLists(); updatePreparation();
  };
  element("heldBackButton").onclick = () => { heldBack = false; placesChanged(); };
  element("meetingButton").onclick = () => { state.direction = "from"; switchesChanged(); };
  element("storedDelete").onclick = async () => { sumKept = pictureKeptAs = ""; clearTimeout(pictureTimer); recentPictures.clear(); stopPreparation(); if (store) await store.clear(); updatePreparation(); };
  element("preparationButton").onclick = () => {
    if (preparationView().offer) preparationAsked = true; else { preparationPaused = !preparationPaused; calculations.setBackgroundPaused(preparationPaused); }
    updatePreparation();
  };
  const prepareSwitch = element("prepareSwitch");
  prepareSwitch.checked = preparesByItself();
  prepareSwitch.onchange = () => { state.prepareViews = prepareSwitch.checked; preparationAsked = false; persist(); updatePreparation(); };
  document.addEventListener("visibilitychange", () => calculations.visibilityChanged());
  document.addEventListener("visibilitychange", lookForExpiredCountries); setInterval(lookForExpiredCountries, settings.millisecondsBetweenExpiryLooks);
}
// The prestored lists give each place as a point; the place is the tile that contains it.
async function loadPrestoredLists() {
  prestoredLists = ((await downloadJson(settings.prestoredListsFile)).lists || []).map((list) => ({ name: String(list.name), places: list.places.map((place) => {
    const tile = tileAtAsInMixedSet(tiles, place.latitude, place.longitude);
    return tile < 0 ? null : { identifierText: tileIdentifierText(tiles, tile), name: String(place.name), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 };
  }).filter(Boolean) })).filter((list) => list.places.length);
  // The coarse tile set finds the site's ready-made results by these lists: its places are other tiles than those the results name.
  if (tiles.tileSet === "coarse" && manifest.prestored) for (const list of prestoredLists) {
    const readyMade = Object.values(manifest.prestored.lists).find((entry) => entry.name === list.name), weights = new Map();
    for (const place of list.places) weights.set(place.identifierText, (weights.get(place.identifierText) || 0) + place.weight);
    if (readyMade) coarseReadyMade.set(listKeyOf([...weights].filter(([, weight]) => weight > 0).map(([identifierText, weight]) => ({ identifierText, weight }))), readyMade);
  }
  renderLists();
}
function renderMarkers() {
  mapView.setPlaceMarkers(state.places.map((place, index) => ({ latitude: tiles.latitudeE7[place.tile] / 1e7, longitude: tiles.longitudeE7[place.tile] / 1e7, label: String(index + 1), title: place.name })), "ring", "outline");
  mapView.setMarkerColour(settings.markerColour);
  mapView.setPlaceOutlines(state.places.map((place) => outlineOf(tiles.levels[0], place.tile)));
}
function placesChanged() { heldBack = false; foregroundComplete = false; persist(); showRecentPicture(); renderPlaces(); renderLists(); renderMarkers(); updatePreparation(); refreshValues(); }

// ---------------------------------------------------------------------------------------------------------------------
// The other views of a saved list, prepared in the background: every direction, kind of day and ticket setting that the
// browser does not hold yet is calculated while nothing else is needed, and kept as sums in the compact layout, so that
// switching later is instant. Whatever the visitor needs now goes first (calculations.js); an edit of the list ends it.

const ALL_VIEWS = DIRECTIONS.flatMap((direction) => KINDS_OF_DAY.flatMap((kind) => TICKET_MODES.map((mode) => ({ direction: direction.key, kindOfDay: kind.key, ticketMode: mode.key }))));
const PREPARATION_MARK = settings.storageKey + "-preparing";
let preparation = null;            // { listSignature, listKey, working: { view, target, accumulator, open } or null, spare, beingKept: names of views on their way into the store, readyCount, stopped }
let preparationPaused = false, preparationAsked = false, preparationClosedPage = false;
// Phones prepare only on request: the engine takes most of the memory a phone browser gives a page, and a long list is
// many minutes of work on battery. Not measured on a real phone.
const preparesByItself = () => (state.prepareViews === null ? !calculations.isPhone : state.prepareViews);
const savedListOnScreen = () => { const current = currentList(); return current && current.own && !heldBack && wantedJobs().length ? state.ownLists[current.index] : null; };
function viewIsReady(view) {
  if (viewNameOf(view) === viewNameOf(state)) return foregroundComplete;
  const target = targetOfPlaces(view);
  return Boolean(store && store.has(sumNameOf(signatureOf([...target].map(([key, entry]) => [key, entry.weight]))))) || [...target.keys()].every((key) => calculations.has(key)) || Boolean(readyMadeOf(target));
}
function stopPreparation() {
  if (!preparation) return;
  calculations.wantBackground([]);
  preparation = null;
  try { sessionStorage.removeItem(PREPARATION_MARK); } catch (error) { /* no session storage */ }
}
// Looks at what is on screen and starts, carries on or ends the background work accordingly.
function updatePreparation() {
  if (!calculations) return;
  const list = store && savedListOnScreen(), wanted = list && (preparesByItself() || preparationAsked) && !preparationClosedPage;
  const listSignature = list ? listSignatureOf(state.places) : "";
  if (preparation && (!wanted || preparation.listSignature !== listSignature)) stopPreparation();
  if (wanted && !preparation) preparation = { listSignature, listKey: shortHash(listSignature), working: null, spare: null, beingKept: new Set(), readyCount: 0, stopped: "" };
  if (preparation) {
    // The visitor has switched to the view that was being prepared: it is calculated in front now.
    if (preparation.working && viewNameOf(preparation.working.view) === viewNameOf(state)) { calculations.wantBackground([]); preparation.spare = preparation.working.accumulator; preparation.spare.reset(); preparation.working = null; }
    preparation.readyCount = ALL_VIEWS.filter(viewIsReady).length;
    if (foregroundComplete && !preparation.working && !preparation.stopped) {
      // First the views that need the timetable already in memory, then those nearest to the one on screen.
      const distance = (view) => (view.ticketMode !== state.ticketMode ? 4 : 0) + (view.kindOfDay !== state.kindOfDay ? 2 : 0) + (view.direction !== state.direction ? 1 : 0);
      const next = ALL_VIEWS.filter((view) => !viewIsReady(view) && !preparation.beingKept.has(viewNameOf(view))).sort((first, second) => distance(first) - distance(second))[0];
      if (next) {
        const target = targetOfPlaces(next), work = preparation.working = { view: next, target, accumulator: preparation.spare || createAccumulator(tiles.count), open: new Set(target.keys()) };
        preparation.spare = null;
        calculations.wantBackground([...target.values()].map((entry) => entry.job), (job, minutes) => takePrepared(work, job, minutes));
      }
    }
    try { if (preparation.working) sessionStorage.setItem(PREPARATION_MARK, "yes"); else sessionStorage.removeItem(PREPARATION_MARK); } catch (error) { /* no session storage */ }
  }
  renderPreparation();
}
// A background result: into the sums of the view being prepared; when the view is complete it is kept. The store's
// worker packs and writes it while the next view is already being calculated.
async function takePrepared(work, job, minutes) {
  if (!preparation || preparation.working !== work) return;
  const key = calculations.keyOf(job);
  work.accumulator.setWeight(key, minutes, work.target.get(key).weight, job); work.open.delete(key);
  renderPreparation();
  if (work.open.size) return;
  const owner = preparation, viewName = viewNameOf(work.view);
  const writing = store.writeSums(sumNameOf(signatureOf([...work.target].map(([targetKey, entry]) => [targetKey, entry.weight]))), sumsToKeep(work.accumulator), owner.listKey);
  owner.beingKept.add(viewName);
  work.accumulator.reset(); owner.spare = work.accumulator; owner.working = null;
  updatePreparation();
  const kept = await writing;
  owner.beingKept.delete(viewName);
  if (preparation !== owner) return;                                               // the list was edited meanwhile
  if (!kept) owner.stopped = "the browser's storage for results is full";
  updatePreparation();
}
// What the line under the list says: { text, button, offer }.
function preparationView() {
  const list = calculations && store && savedListOnScreen();
  if (!list) return { text: "" };
  const total = ALL_VIEWS.length;
  if (!preparation) {
    if (ALL_VIEWS.every(viewIsReady)) return { text: "All " + total + " views of this list are ready: direction, kind of day and ticket setting switch at once." };
    return { text: preparationClosedPage ? "The device closed this page while it was preparing the other views of this list. They are calculated when you switch to them." : "The other views of this list (direction, kind of day, ticket setting) are calculated when you switch to them.", button: "Prepare them now", offer: true };
  }
  const ready = preparation.readyCount, failure = calculations.state.backgroundFailure;
  if (ready >= total) return { text: "All " + total + " views of this list are ready: direction, kind of day and ticket setting switch at once." };
  if (preparation.stopped || failure) return { text: "Preparing the other views of this list stopped at " + ready + " of " + total + ": " + (preparation.stopped || failure) + "." };
  if (preparationPaused) return { text: "Preparing the other views of this list is paused: " + ready + " of " + total + " ready.", button: "Resume" };
  const work = preparation.working, places = work ? " (place " + Math.min(work.target.size, work.target.size - work.open.size + 1) + " of " + work.target.size + ")" : "";
  return { text: "Preparing the other views of this list: " + Math.min(total, ready + 1) + " of " + total + (work && work.target.size > 1 ? places : ""), button: "Pause" };
}
function renderPreparation() {
  const view = preparationView(), note = element("preparationNote");
  note.hidden = !view.text; element("preparationText").textContent = view.text;
  element("preparationButton").hidden = !view.button; element("preparationButton").textContent = view.button || "";
}

// ---------------------------------------------------------------------------------------------------------------------
// Selecting a tile

function nameOfTile(tile) {
  const first = tiles.accessOffsets[tile];
  if (stations && tiles.accessOffsets[tile + 1] > first) return "Near " + stations.nameOf(tiles.accessStations[first]);
  return (tiles.latitudeE7[tile] / 1e7).toFixed(4) + "° N, " + (tiles.longitudeE7[tile] / 1e7).toFixed(4) + "° E";
}
let latestPoint = null;
// outlinesLoaded: the outlines of the countries around this point have been asked for already.
function selectPoint(latitude, longitude, name, moveMap, outlinesLoaded = false) {
  const tile = tileAt(tiles, latitude, longitude), point = (latestPoint = {});
  if (tile < 0 && !outlinesLoaded) { loadOutlinesAt(countryIndex, [[latitude, longitude]]).then(() => { if (point === latestPoint) selectPoint(latitude, longitude, name, moveMap, true); }); return false; }
  const lacking = tile < 0 ? countryToSwitchOn(latitude, longitude) : "";
  if (lacking && isEverywhere()) {
    const load = () => { showFinderNote("Loading " + countryNames([lacking]) + "…"); switchCountries(keysToLoad([lacking]), { latitude, longitude, name }); };
    // Searched for on purpose: loaded at once, unless other countries have to go for it. A tap on the map may be an accident, and the page starts again for it.
    const leaving = leavingText([lacking]);
    if (name && !leaving) load(); else showFinderNote([nameWithCapital(lacking) + (lacking === "netherlands" ? " are" : " is") + " not loaded yet.", leaving].filter(Boolean).join(" "), true, { label: "Load " + countryNames([lacking]) + " (" + downloadText(lacking) + ")", run: load });
    return false;
  }
  if (lacking) { showFinderNote("That point is in " + countryNames([lacking]) + ", which is not switched on.", true, { label: "Switch on " + countryNames([lacking]) + " (" + downloadText(lacking) + ")", run: () => switchCountries([...(countries ? countries.keys : []), lacking], { latitude, longitude, name }) }); return false; }
  if (tile < 0) { showFinderNote("That point is outside " + areaText() + ". Every tile of " + areaText() + " can be a place."); return false; }
  state.selection = { tile, name: name || nameOfTile(tile), named: Boolean(name), latitude, longitude };
  if (moveMap) mapView.showPoint(tiles.latitudeE7[tile] / 1e7, tiles.longitudeE7[tile] / 1e7);
  renderSelection();
  if (calculations && timesToCalculate(targetOfPlaces()).length) refreshValuesSoon();
  return true;
}
// The lines a tile shows: its value, then the places with their own times, as far as their results are in memory. With
// many places the selected tile (detailed) names only the three nearest and the three farthest, and a tile under the
// pointer just says how many places count. A long list keeps only its sums, so there the places are not named at all.
// Whether hours of the night (23 to 5) are among those that count now.
const nightCounts = () => Boolean(shares) && [23, 0, 1, 2, 3, 4].some((hour) => shares[hour] > 0);
function fairTimesAt(tile) {
  const parts = partsThatCount(), times = countedJobs.map((job) => placeTimes.at(calculations.keyOf(job), tile, parts)), weights = countedJobs.map((job) => job.weight);
  return { times, weights, fairness: fairnessOf(times, weights) };
}
function valueLines(tile, detailed) {
  const lines = [];
  if (!tileValues) return lines;
  if (apartLineOf(tile)) return [apartLineOf(tile)];
  if (isTheOnlyPlace(tile)) return ["This is your place."];
  if (tilesNotYet && tilesNotYet[tile]) return ["calculating…"];
  const value = tileValues[tile], many = countedJobs.length > settings.placesNamedPerTile;
  // The number is a mean over many departures, not one journey: the card and the tooltip say so beside it.
  // Trial "fairness": the minutes of "Short and fair" are no trip anybody makes, so the average stands before them.
  const across = acrossShown(), isFair = trialChoice("fairness") === "on" && placeTimesReady(), fair = isFair ? fairTimesAt(tile) : null;
  const averageLine = (minutes) => "<b>" + minutesText(minutes) + "</b>" + (minutes === minutes ? (longestShown() ? " for the longest trip, on average" : " on average") + (nightCounts() ? ", nights included" : nightIsApart() ? " by day" : "") : "");
  if (across === "fair" && value === value) lines.push(averageLine(averageOf(fair.times, fair.weights)), "counts as <b>" + minutesText(value) + "</b>, as trips are unequal");
  else lines.push(averageLine(value));
  const fairnessLine = !isFair ? "" : fair.fairness === fair.fairness ? "Fairness <b>" + Math.round(fair.fairness) + "%</b>" : NO_FAIRNESS;
  if (across === "fairness") lines.unshift(fairnessLine);
  if (differenceLine(tile)) lines.unshift(differenceLine(tile));
  if (detailed && nightLineOf(tile)) lines.push(nightLineOf(tile));
  if (placeTimesReady() && (!many || detailed)) {
    const parts = partsThatCount(), each = countedJobs.map((job) => ({ job, minutes: placeTimes.at(calculations.keyOf(job), tile, parts) }));
    // Compared, the places keep the order of the list, so that two cards can be read side by side.
    if (!isComparing()) each.sort((first, second) => (second.minutes === second.minutes ? second.minutes : Infinity) - (first.minutes === first.minutes ? first.minutes : Infinity) || 0);
    // Longest first, each with a bar in the colour of its time: who travels far is seen before it is read.
    const most = Math.max(1, ...each.map((entry) => entry.minutes || 0));
    return lines.concat("<span class=\"eachTime\">" + each.map((entry) => { const isKnown = entry.minutes === entry.minutes;
      const own = isComparing() && tile !== here.tile ? entry.minutes - placeTimes.at(calculations.keyOf(entry.job), here.tile, parts) : NaN;
      if (own === own) return "<span class=\"eachName\">" + escapeText(entry.job.name) + "</span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span> <span class=\"eachDifference\">" + quickerOrSlower(own) + "</span>";
      return "<span class=\"eachName\">" + escapeText(entry.job.name) + (entry.job.weight !== 1 ? " · weight " + entry.job.weight : "") + "</span> <span class=\"eachBar\"><i style=\"width:" + (isKnown ? Math.max(2, 100 * entry.minutes / most) : 100).toFixed(0) + "%;background:" + (isKnown ? colourOf(entry.minutes) : NO_CONNECTION_COLOUR) + "\"></i></span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span>"; }).join(" ") + "</span>", across === "fairness" || !fairnessLine ? [] : fairnessLine);
  }
  if (fairnessLine && across !== "fairness") lines.push(fairnessLine);
  const hours = many && !detailed ? null : countedJobs.map((job) => calculations.hoursInMemory(job, tile));
  if (detailed && timesToCalculate(targetOfPlaces()).length) lines.push("<span class=\"quietText\">each place’s own time is being worked out…</span>");
  if (!hours || hours.some((hoursOfPlace) => !hoursOfPlace)) { if (countedJobs.length > 1) lines.push("weighted mean over " + countedJobs.length + " places"); return lines; }
  const entries = countedJobs.map((job, index) => ({ job, minutes: minutesOfTile(hours[index], 0, shares) }));
  const line = (entry) => arrow(entry.job.direction) + " " + escapeText(entry.job.name) + ": " + minutesText(entry.minutes >= settings.noConnectionMinutes ? NaN : entry.minutes) + (countedJobs.length > 1 && (!many || entry.job.weight !== 1) ? " · weight " + entry.job.weight : "");
  if (!many) return lines.concat(entries.map(line));
  entries.sort((first, second) => first.minutes - second.minutes);
  return lines.concat("weighted mean over " + entries.length + " places", "<span class=\"quietText\">nearest</span>", entries.slice(0, 3).map(line), "<span class=\"quietText\">farthest</span>", entries.slice(-3).reverse().map(line)).flat();
}
// The tile's time in each part of the day, once every place is in.
function daypartLineOf(tile) {
  if (tileValues && (apartLineOf(tile) || isTheOnlyPlace(tile))) return "";
  if (longestShown() || isFairnessChosen() || state.activeDaypart >= 0 || !tileValues || !countedJobs.length || countedJobs.length < wantedJobs().length || homePreviewShown() || tilesNotYet) return "";
  const parts = state.dayparts.map((daypart, index) => [daypart.name, hourShares(state.dayparts, index)]).filter(([, own]) => own).map(([name, own]) => "<span class=\"daypartTime\">" + escapeText(name) + " <b>" + minutesText(accumulator.valueAt(tile, own)) + "</b></span>");
  return parts.length > 1 ? "<span class=\"daypartTimes\">" + parts.join("") + "</span>" : "";
}
const escapeText = (text) => text.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[character]));
// Residents are counted in Germany and estimated elsewhere: an estimate says so and is rounded to two digits.
function residentsText(tile) {
  const residents = tiles.population[tile];
  if (!countries || keyOfTile(tile) === HOME_KEY || !residents) return residents.toLocaleString("en");
  const step = 10 ** Math.max(0, Math.floor(Math.log10(residents)) - 1);
  return "about " + (Math.round(residents / step) * step).toLocaleString("en");
}
function renderSelection() {
  const card = element("selectionCard"), selection = state.selection;
  card.hidden = !selection;
  if (!mapView) return;
  if (!selection) { mapView.setSelection(null); return; }
  mapView.setSelection(outlineOf(tiles.levels[0], selection.tile));
  const placeNumber = state.places.findIndex((place) => place.tile === selection.tile);
  element("selectionName").textContent = placeNumber >= 0 ? state.places[placeNumber].name : selection.name;
  const lines = valueLines(selection.tile, true);
  if (placeNumber < 0 && lines.length && !isComparing()) lines[0] += daypartLineOf(selection.tile);
  const saving = savingAt(selection.tile);
  if (saving === saving) { const sentence = savingSentence(saving, state.direction === "to"); lines.push(saving >= LEAST_SAVING && !isFairnessChosen() && !(here && here.tile === selection.tile) ? "<button type=\"button\" class=\"savingButton\">" + sentence + "</button>" : sentence); }
  lines.push(residentsText(selection.tile) + " residents in this tile");
  if (gapLineOf(selection.tile)) lines.push(gapLineOf(selection.tile));
  element("selectionValues").innerHTML = lines.join("<br>");
  if (selection.announcedTile !== selection.tile) { selection.announcedTile = selection.tile; announce(element("selectionName").textContent + ". " + element("selectionValues").innerText.replace(/\n+/g, ". ")); }
  const button = element("addPlaceButton");
  button.disabled = placeNumber >= 0 || Boolean(selection.isWaiting); button.textContent = selection.isWaiting ? "Loading the tiles…" : placeNumber >= 0 ? "Place " + (placeNumber + 1) + " of your list" : state.places.length ? "＋ Add as place" : state.direction === "to" ? "Show travel times to here" : "Show travel times from here";
  const compare = element("compareButton"), value = tileValues && !(tilesNotYet && tilesNotYet[selection.tile]) ? tileValues[selection.tile] : NaN;
  compare.hidden = isFairnessChosen() || value !== value || Boolean(here && here.tile === selection.tile) || (placeNumber >= 0 && countedJobs.length < 2); compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;
}
// The ＋ beside a search result: it becomes a place at once, and the map shows it with its surroundings.
async function addResultAsPlace(result) {
  if (!selectPoint(result.latitude, result.longitude, result.label, false)) return;
  await addSelectionAsPlace();
  if (state.places.length) showSurroundings();
  if (state.selection && state.places.some((place) => place.tile === state.selection.tile)) { state.selection = null; renderSelection(); }      // the map and the search are free for the next place
  element("searchInput").value = "";
}
async function addSelectionAsPlace() {
  const selection = state.selection, coarse = selection && countryWithLargeTilesAt(selection.tile);
  // A place is a small tile where the country has some.
  if (coarse) {
    selection.isWaiting = true; renderSelection();
    const isDone = await refineCountries([coarse]);
    selection.isWaiting = false; renderSelection();
    if (!isDone) { showFinderNote("The small tiles of " + countryNames([coarse]) + " could not be loaded, so no place can be added there now.", true); return; }
    if (state.selection !== selection) return;
  }
  if (!selection || state.places.some((place) => place.tile === selection.tile)) return;   // a loaded list may hold two places on one tile; by hand it is not offered
  const place = { identifierText: tileIdentifierText(tiles, selection.tile), tile: selection.tile, name: selection.name.replace(/^Near /, ""), weight: 1 };
  const wereApart = placesAreApart();
  state.places.push(place);
  placesChanged();
  if (!wereApart && placesAreApart()) showFinderNote("Nothing connects " + place.name + " with the other places on this map yet, so the map stays grey.", true, { label: "Take it out again", run: () => { showFinderNote(""); state.places = state.places.filter((other) => other !== place); placesChanged(); } });
  else offerNearby(place);
  // The search had brought the map to street level: back out to where the colours say something, with all places in view.
  // Only when the page moved the map there and the visitor has not moved it since.
  if (mapView.isWhereThePageBroughtIt() && mapView.map.getZoom() > settings.zoomAfterAdding) showSurroundings();
}
function showSurroundings() { mapView.map.fitBounds(placesBounds(), { padding: 40, maxZoom: settings.zoomAfterAdding, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800 }); }

function showTooltip(latitude, longitude, x, y) {
  const tooltip = element("tooltip");
  if (!drawn) { tooltip.hidden = true; mapView.revealMarkers(x, y, -1, false, settings.markerPointing); return; }
  const index = tileAt(tiles, latitude, longitude);
  mapView.revealMarkers(x, y, index < 0 ? -1 : state.places.findIndex((place) => place.tile === index), false, settings.markerPointing);
  if (index < 0) { tooltip.hidden = true; return; }
  const lines = ["<span class=\"quietText\">" + escapeText(nameOfTile(index)) + "</span>", ...valueLines(index)];
  if (!tileValues) lines.push(wantedJobs().length ? "calculating…" : "no travel times yet: add a place");
  tooltip.innerHTML = lines.join("<br>"); tooltip.hidden = false;
  const mapBox = element("map").getBoundingClientRect();
  tooltip.style.left = Math.min(mapBox.left + x + 14, window.innerWidth - tooltip.offsetWidth - 8) + "px";
  tooltip.style.top = Math.min(mapBox.top + y + 14, window.innerHeight - tooltip.offsetHeight - 8) + "px";
}

// ---------------------------------------------------------------------------------------------------------------------
// Search and "my location"

// action: { label, run }: a button behind the text.
function showFinderNote(text, stay, action) {
  showNote(element("finderNote"), text, action);
  clearTimeout(finderNoteTimer);
  if (text && !stay) finderNoteTimer = setTimeout(() => { element("finderNote").hidden = true; }, 6000);
}
function showNote(note, text, action) {
  note.textContent = text; note.hidden = !text;
  if (action) { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; button.textContent = action.label; button.onclick = action.run; note.append(" ", button); }
}
// The field can be seen and typed in long before the tiles are there. What a visitor asks for until then waits, and says so.
let searchIsReady = false, waitingForSearch = null;
function whenSearchIsReady(run) {
  if (searchIsReady) { run(); return; }
  waitingForSearch = run; document.body.classList.add("searchWaits");
  showFinderNote("Still loading. Your search starts by itself.", true);
}
function searchCanStart() {
  if (searchIsReady) return;
  searchIsReady = true;
  if (element("finderNote").hidden && new URLSearchParams(location.hash.slice(1)).has("trials")) tellTrials();      // a question that stands there goes first
  const run = waitingForSearch; waitingForSearch = null; document.body.classList.remove("searchWaits");
  if (run) { showFinderNote(""); run(); }
}
function setUpSearch() {
  const input = element("searchInput"), box = element("searchResults");
  let typingTimer = null, pickFirst = false;
  const hide = () => { isAsking = null; box.hidden = true; box.textContent = ""; };
  const pick = (result) => { hide(); showFinderNote(""); input.blur(); if (selectPoint(result.latitude, result.longitude, result.label, true)) element("addPlaceButton").focus({ preventScroll: true }); };
  // Entries on the screen are never made anew or moved for the same question: a finger may be on its way to one.
  let shownFor = "", shownCount = 0;
  function show(results, question, isWaiting) {
    const more = box.querySelector(".searchMore"); if (more) more.remove();
    if (box.hidden || shownFor !== question || box.childElementCount !== shownCount) { box.textContent = ""; shownFor = question; shownCount = 0; }
    for (const result of results.slice(shownCount)) {
      const button = document.createElement("button"); button.type = "button"; button.className = "searchResult";
      const label = document.createElement("span"); label.textContent = result.label;
      const detail = document.createElement("small"); const lacking = isInUse(result.latitude, result.longitude) ? "" : countryToSwitchOn(result.latitude, result.longitude);
      const country = result.country || (lacking ? countryNames([lacking]) : countryNameOfTile(tileAt(tiles, result.latitude, result.longitude)));
      detail.textContent = [result.detail, country.replace(/^the /, "The ") + (lacking && !isEverywhere() ? ", not switched on" : "")].filter(Boolean).join(" · ");
      button.append(label, detail); button.onclick = () => pick(result);
      box.append(button); shownCount++;
      if (lacking) continue;
      const add = document.createElement("button"); add.type = "button"; add.className = "addResult"; add.textContent = "＋"; add.title = "Add as place"; add.setAttribute("aria-label", "Add " + result.label + " as a place");
      add.onclick = () => { hide(); showFinderNote(""); input.blur(); addResultAsPlace(result); };
      const row = document.createElement("div"); row.className = "resultRow"; button.replaceWith(row); row.append(button, add);
    }
    if (isWaiting) { const line = document.createElement("div"); line.className = "searchMore"; line.textContent = "Searching addresses…"; box.append(line); }
    box.hidden = !box.childElementCount;
  }
  let isAsking = null;
  async function run() {
    const question = input.value.trim();
    if (question.length < 3) { hide(); if (!searchIsReady && waitingForSearch) { waitingForSearch = null; document.body.classList.remove("searchWaits"); showFinderNote(""); } return; }
    if (!searchIsReady) { whenSearchIsReady(run); return; }
    const asking = (isAsking = {});
    const answer = await search(question, mapView.centre(), () => loadStations(manifest, countries, canonicalStations), (latitude, longitude) => isInUse(latitude, longitude) || Boolean(countryToSwitchOn(latitude, longitude)), searchArea(),
      (results) => loadOutlinesAt(countryIndex, results.filter((result) => !isInUse(result.latitude, result.longitude)).map((result) => [result.latitude, result.longitude])),
      (early) => { if (input.value.trim() === question && isAsking === asking) { showFinderNote(""); show(early, question, true); } });
    if (!answer || isAsking !== asking || input.value.trim() !== question) return;
    show(answer.results, question); box.dataset.source = answer.source; box.dataset.question = question;
    box.hidden = !answer.results.length;
    if (answer.results.length) announce(answer.results.length + (answer.results.length === 1 ? " result" : " results") + ". Arrow down to choose.");
    showFinderNote(answer.source === "stations" ? (answer.results.length ? "The address search is not answering. These are stops from the timetable." : "The address search is not answering, and no stop has this name.")
      : answer.results.length ? "" : "Nothing found in the countries on this map.", true);
    if (pickFirst && answer.results.length) pick(answer.results[0]);
    pickFirst = false;
  }
  if (input.value.trim()) run();                                  // typed before this program was there
  input.addEventListener("focus", () => input.select());          // the next search replaces the last one
  input.addEventListener("input", () => { clearTimeout(typingTimer); pickFirst = false; typingTimer = setTimeout(run, settings.searchTypingPauseMilliseconds); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { clearTimeout(typingTimer); const first = !box.hidden && shownFor === input.value.trim() && box.querySelector(".searchResult"); if (first) { first.click(); return; } pickFirst = true; run(); }
    if (event.key === "Escape") { hide(); input.blur(); }
    if (event.key === "ArrowDown" && box.querySelector(".searchResult")) { event.preventDefault(); box.querySelector(".searchResult").focus(); }
  });
  // The arrow keys walk through the results; above the first one lies the search field.
  box.addEventListener("keydown", (event) => {
    const all = [...box.querySelectorAll(".searchResult")], here = event.target.closest(".searchResult"), next = !here ? null : event.key === "ArrowDown" ? all[all.indexOf(here) + 1] || here : event.key === "ArrowUp" ? all[all.indexOf(here) - 1] || input : event.key === "Escape" ? input : null;
    if (next) { event.preventDefault(); next.focus(); if (event.key === "Escape") hide(); }
  });
  const locate = () => {
    if (!navigator.geolocation) { showFinderNote("This browser does not give its location."); return; }
    showFinderNote("Asking the device for its location…", true);
    navigator.geolocation.getCurrentPosition(
      (position) => { showFinderNote(""); selectPoint(position.coords.latitude, position.coords.longitude, "My location", true); },
      () => showFinderNote("The location is not available. Search or tap the map instead."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  element("locateButton").onclick = () => whenSearchIsReady(locate);
}

// ---------------------------------------------------------------------------------------------------------------------
// Switches and dayparts

// The buttons of a switch are made anew after a choice; the keyboard stays where it was.
function focusAgain(container, selector) { const button = container.querySelector(selector); if (button) button.focus({ preventScroll: true }); }
function renderSwitch(container, options, current, choose) {
  container.textContent = "";
  for (const option of options) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = option.label; button.dataset.value = option.key;
    button.className = option.key === current ? "on" : ""; button.setAttribute("aria-pressed", String(option.key === current)); button.onclick = () => { choose(option.key); focusAgain(container, `[data-value="${option.key}"]`); };
    container.append(button);
  }
}
function renderSwitches() {
  renderSwitch(element("directionSwitch"), DIRECTIONS, state.direction, (key) => { state.direction = key; switchesChanged(); });
  renderSwitch(element("kindOfDaySwitch"), KINDS_OF_DAY, state.kindOfDay, (key) => { state.kindOfDay = key; switchesChanged(); });
  renderSwitch(element("ticketSwitch"), TICKET_MODES, state.ticketMode, (key) => { state.ticketMode = key; switchesChanged(); });
  renderTicketSwitch();
  const across = element("acrossSwitch");
  across.hidden = !placeTimesReady() && !(acrossPlaces !== "average" && isSeveralOn(countedJobs.length));
  if (!across.hidden) renderSwitch(across, acrossChoices(), acrossPlaces, (key) => { acrossPlaces = key; if (here && isFairnessChosen()) { here = null; mapView.setHere(null); } showValues(); renderSwitches(); });
  renderFilter();
}
// The filter slider: one position per time that changes something, the last one lets everything pass. Its track shows
// the colours of the steps that pass at each position.
function renderFilter() {
  const slider = element("filterSlider"), choices = filterChoices(), within = filterInForce();
  slider.disabled = choices.length < 2;
  slider.closest(".filterRow").classList.toggle("isEmpty", slider.disabled);
  slider.min = "0"; slider.max = String(Math.max(1, choices.length - 1)); slider.step = "1";
  slider.value = String(choices.length < 2 || !within ? slider.max : choices.indexOf(within));
  const colourOfEnd = (end) => { const step = FIELD_ENDS.findIndex((fieldEnd) => fieldEnd >= end); return ALL_COLOURS[step < 0 ? FIELD_ENDS.length : step]; };   // beyond the last border: the last step
  const runs = [];                                                                   // neighbouring stops of one colour form one stretch of the track
  choices.forEach((end, number) => { const colour = colourOfEnd(end), last = runs[runs.length - 1]; if (last && last.colour === colour) last.to = number + 1; else runs.push({ colour, from: number, to: number + 1 }); });
  slider.style.setProperty("--track", choices.length < 2 ? settings.notCalculatedYetColour : "linear-gradient(to right, " + runs.map((run) => run.colour + " " + (100 * run.from / choices.length).toFixed(2) + "% " + (100 * run.to / choices.length).toFixed(2) + "%").join(", ") + ")");
  if (fairnessValues && choices.length > 1) slider.style.setProperty("--track", "#8f8e88");      // travel-time colours below the scale of fairness would be taken for its own
  element("filterValue").textContent = choices.length > 1 && fairnessValues ? (within ? "on average within " + timeText(within) : "all") : choices.length < 2 ? "" : within ? "within " + timeText(within) : tilesWithoutConnection ? "all" : "all (up to " + timeText(choices[choices.length - 1]) + ")";
  slider.oninput = () => { const chosen = filterChoices()[Number(slider.value)]; state.filterMinutes = Number(slider.value) >= Number(slider.max) ? 0 : chosen; persist(); renderFilter(); drawHexagons(true); };
}
// Complete sums that are still waiting to be kept are kept before the view changes: the visitor may well come back to them.
function switchesChanged() { keepSumsNow(); foregroundComplete = false; persist(); showRecentPicture(); renderSwitches(); renderLists(); refreshValues(); }

function renderDayparts() {
  const bar = element("daypartBar"); bar.textContent = "";
  const chip = (label, index) => {
    const button = document.createElement("button"); button.type = "button"; button.className = "chip" + (index === state.activeDaypart ? " on" : ""); button.textContent = label; button.setAttribute("aria-pressed", String(index === state.activeDaypart));
    button.onclick = () => { state.activeDaypart = index; persist(); renderDayparts(); refreshValues(); focusAgain(bar, ".on"); };
    bar.append(button);
  };
  chip("Overall", -1);
  state.dayparts.forEach((daypart, index) => chip(daypart.name, index));
  const add = document.createElement("button"); add.type = "button"; add.className = "chip"; add.textContent = "＋ new";
  add.onclick = () => { state.dayparts.push({ name: "Custom " + (state.dayparts.length + 1), hours: [9, 10, 11, 12, 13, 14, 15, 16], weight: 1 }); state.activeDaypart = state.dayparts.length - 1; persist(); renderDayparts(); refreshValues(); };
  bar.append(add);

  const editor = element("daypartEditor"), hint = element("overallHint");
  hint.innerHTML = "<b>Overall</b> combines the parts of the day by their weights" + (nightsApart().length ? "; the night has weight 0 and does not count" : "") + ". Choose a part to see it alone or to change its weight and hours.";
  editor.hidden = state.activeDaypart < 0; hint.hidden = state.activeDaypart >= 0;
  if (state.activeDaypart < 0) return;
  const daypart = state.dayparts[state.activeDaypart], name = element("daypartName"), weight = element("daypartWeight"), grid = element("hourGrid");
  name.value = daypart.name; weight.value = String(daypart.weight);
  name.oninput = () => { daypart.name = name.value.slice(0, 40) || "?"; persist(); bar.querySelector(".chip.on").textContent = daypart.name; renderLegend(); };
  weight.oninput = () => { daypart.weight = Math.max(0, Number(weight.value) || 0); persist(); refreshValuesSoon(); };
  grid.textContent = "";
  for (let hour = 0; hour < 24; hour++) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = String(hour).padStart(2, "0");
    button.title = hour + ":00 to " + (hour + 1) + ":00"; button.setAttribute("aria-label", button.title);
    const mark = () => { button.className = daypart.hours.includes(hour) ? "on" : ""; button.setAttribute("aria-pressed", String(daypart.hours.includes(hour))); };
    mark();
    button.onclick = () => {
      const position = daypart.hours.indexOf(hour);
      if (position >= 0) daypart.hours.splice(position, 1); else daypart.hours.push(hour);
      mark(); persist(); refreshValuesSoon();
    };
    grid.append(button);
  }
  element("daypartDelete").onclick = () => { state.dayparts.splice(state.activeDaypart, 1); state.activeDaypart = -1; persist(); renderDayparts(); refreshValues(); };
}

// ---------------------------------------------------------------------------------------------------------------------
// About

function dateText(yyyymmdd) {
  const text = String(yyyymmdd), date = new Date(Date.UTC(Number(text.slice(0, 4)), Number(text.slice(4, 6)) - 1, Number(text.slice(6, 8))));
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const linkText = (source) => "<a href=\"" + escapeText(source.url) + "\" target=\"_blank\" rel=\"noopener\">" + escapeText(source.publisher) + "</a>, <a href=\"" + escapeText(source.licence_url) + "\" target=\"_blank\" rel=\"noopener\">" + escapeText(source.licence) + "</a>";
// The sources of the additional sets of a country, each with its own licence, apart from the country's own.
const setCredits = (key) => setsInUse().filter((set) => set.country === key).map((set) => " · " + escapeText(set.name) + " (additional set): timetable " + set.sources.map(linkText).join("; ") + ", walks to its stops " + linkText(set.walks_source)).join("");
// The credits: what holds for the whole map, then every country in use, Germany among them, in alphabetical order.
function allCredits() {
  const ofCountries = [["Germany", GERMAN_CREDITS], ...(countries ? countries.keys : []).map((key) => { const country = countryIndex.countries[key]; return [country.name.replace(/^the /, "The "), "timetable " + linkText(country.timetable) + ", residents " + linkText(country.residents_source) + setCredits(key)]; })];
  const sortName = ([name]) => name.replace(/^The /, "");
  ofCountries.sort((first, second) => sortName(first).localeCompare(sortName(second), "en"));
  return CREDITS + ofCountries.map(([name, text]) => "<br><b>" + escapeText(name) + "</b>: " + text).join("");
}
const aboutSets = (key) => setsInUse().filter((set) => set.country === key).map((set) => "<b>" + escapeText(set.name) + "</b>: an additional set under a licence of its own. It is kept in files of its own and brought together with the timetable of " + escapeText(countryNames([key])) + " only in this browser. " +
  set.sources.map((source) => escapeText(source.notice) + " (" + linkText(source) + (source.updated ? ", updated " + escapeText(source.updated) : "") + ").").join(" ") + " Timetable of " + KINDS_OF_DAY.map((kind) => dateText(set.days[kind.key].date) + " (" + kind.label + ")").join(", ") + ". " + [...set.notes, ...(set.between ? [] : ["Changes on foot between its stops and the others are estimated from the straight line."])].map(escapeText).join(" ") + "<br><br>").join("");
// Every country in use, Germany among them, in alphabetical order: its timetable days and what is special there.
function aboutCountries() {
  const dayText = (key, kind) => {
    const day = (key === HOME_KEY ? manifest : countryIndex.countries[key]).days[kind.key];
    return dateText(day.date) + (day.train_date && day.train_date !== day.date ? ", trains " + dateText(day.train_date) : "") + (day.fill_date ? ", routes without a trip that day " + dateText(day.fill_date) : "");
  };
  const notesOf = (key) => (key === HOME_KEY ? (manifest.days.weekday.train_date ? ["Trains and other transport come from different days, so that neither large closures of the railway nor school holidays distort the map."] : []).concat("Version of the timetable: " + manifest.feed.version + ".") : countryIndex.countries[key].notes).map(escapeText).join(" ");
  const keys = [HOME_KEY, ...(countries ? countries.keys : [])].sort((one, other) => nameWithCapital(one).replace(/^The /, "").localeCompare(nameWithCapital(other).replace(/^The /, ""), "en"));
  return "<b>Timetable days</b><br>" + keys.map((key) => "<b>" + escapeText(nameWithCapital(key)) + "</b>: " + KINDS_OF_DAY.map((kind) => dayText(key, kind)).join("; ") + ". " + notesOf(key)).join("<br>") + "<br><br>" + keys.map(aboutSets).join("") +
    "<b>School holidays are not covered</b> by any kind of day. Delays, disruptions and on-demand booking rules are not either." +
    (countries ? " Residents are a census count in Germany and an estimate elsewhere.<br><br>Across a border, stops that both timetables know are treated as one and trips they both hold as one trip. Where two timetables do not fit together with certainty, the change is left out, so a time can be too long but not too short for that reason." : "") + "<br><br>";
}
function renderAbout() {
  element("aboutText").innerHTML = "<b>" + PAGE_TITLE + "</b> shows travel times by public transport and on foot, door to door, between your places and every tile of " + areaText() + " (" + (tiles ? tiles.count : manifest.tiles.count + (tileSetOfVisit === "coarse" ? 0 : manifest.finer_tiles.groups.split.tiles / 7 * 6)).toLocaleString("en") + (tileSetOfVisit === "mixed" ? " hexagons: about 0.1 km² where people live, 0.7 km² elsewhere). " : " hexagons of about 0.7 km²). ") +
    "Each value is the average over the departures within an hour, waiting included; walking is at " + manifest.walking.kilometres_per_hour + " km/h on real paths. A change takes at least 3 minutes between buses or trams and 5 between trains, and up to 10 between trains at the largest stations; where a country publishes its own change times, those count.<br><br>" +
    aboutCountries() +
    "<b>D-Ticket only</b> leaves out every trip the Deutschlandticket does not cover: long-distance trains (such as ICE, IC, EC, RJ, night trains, TGV, FlixTrain) and long-distance coaches (" +
    manifest.days.weekday.trips_not_covered_by_deutschlandticket.toLocaleString("en") + " of " + manifest.days.weekday.trips.toLocaleString("en") + " trips on Mon–Thu). The feed has no fares, so trips are sorted by operator and train category; single exceptions are possible, " +
    "for example a tourist railway, a ferry or a stretch abroad that the ticket does not cover.<br><br>" +
    "Everything is calculated on this device, except the prestored lists: their results were calculated the same way when the site was built and are downloaded ready-made. " +
    "To keep them small they are rounded: nearly all values keep their colour, but some are a few minutes off, and a single hour of a very long journey can be up to about a quarter of an hour off. Everything the page keeps in this browser of your own places and lists is packed with a tolerance of about " + (0.5 + settings.keptSumToleranceMinutes).toLocaleString("en") + " minutes (" + Math.round(settings.keptSumToleranceShare * 100) + "% for long times). Your places and lists are kept in this browser only and are never sent anywhere; so are the results of the calculations, which are kept in this browser's storage so that the next visit starts faster (the Calculations section says how much and can delete them). The address search sends what you type and the rough centre of the map (to about one kilometre) to the search service; the background map is loaded from the map service.";
  element("creditsText").innerHTML = "<b>Credits.</b> Background map: OpenFreeMap © OpenMapTiles, data from OpenStreetMap · Libraries: MapLibre GL JS (BSD 3-Clause), h3-js (Apache 2.0) · " + allCredits();
}

function showStartNote(text, isFailure) {
  const note = element("startNote");
  note.textContent = text; note.hidden = !text; note.classList.toggle("failure", Boolean(isFailure));
}
const failureText = (error) => String((error && error.message) || error), isDownloadFailure = (error) => failureText(error).startsWith(DOWNLOAD_FAILED);
// Says what stopped the page and offers to start again. Files that have arrived are kept, so only the missing ones are fetched then.
function showFailure(beginning, error) {
  showStartNote(isDownloadFailure(error) ? (navigator.onLine === false ? "There is no connection at the moment." : "The connection kept breaking off while the page was loading its data.") + " What has arrived is kept." : beginning + failureText(error), true);
  addTryAgain();
}
// While everything only trickles in, the page says so and goes on loading.
let pageTrickles = false;
function renderStartNote() {
  if (calculations && calculations.state.failure) { showFailure("The calculation stopped: ", calculations.state.failure); return; }
  const isSlow = pageTrickles || Boolean(calculations && calculations.isTrickling());
  showStartNote(isSlow ? "The connection is very slow at the moment. The page goes on loading." : "");
  if (isSlow) addTryAgain();
}
function addTryAgain() {
  const button = document.createElement("button");
  button.type = "button"; button.id = "tryAgain"; button.textContent = "Try again"; button.onclick = () => location.reload();
  element("startNote").append(" ", button);
}

// ---------------------------------------------------------------------------------------------------------------------
// Start

async function start() {
  // The tile set is chosen before anything is loaded. The sizes in the settings are those of the coarse tiles; fine ones are smaller by the square root of 7.
  const choice = readCountryChoice(keysInText(countriesInAddress().get("countries")));
  countriesClosed = choice.closed; countriesSwitchedOff = choice.isSwitchedOff;
  readTrials();
  let linkWaits = null;
  const fineAtStart = new Set();      // the countries with a place, on the map or in a list of the visitor's own: with small tiles from the start
  tileSetOfVisit = chooseTileSet();
  if (tileSetOfVisit === "mixed") { settings.tileInnerRadiusMetres /= Math.sqrt(7); settings.tileOuterRadiusMetres /= Math.sqrt(7); }
  markFineBusy(true);
  addEventListener("visibilitychange", () => markFineBusy(fineIsBusy));
  element("panelHeader").onclick = () => { const collapsed = element("panel").classList.toggle("collapsed"); element("panelHeader").setAttribute("aria-expanded", String(!collapsed)); };
  element("compareButton").onclick = () => { compareWith(state.selection); const end = document.getElementById("compareEnd"); if (end) end.focus({ preventScroll: true }); };
  element("selectionValues").onclick = (event) => { if (event.target.closest(".savingButton")) element("compareButton").click(); };
  element("selectionClose").onclick = () => { state.selection = null; renderSelection(); };
  // With the keyboard (detail 0) the next step after adding a place is the next search.
  element("addPlaceButton").onclick = async (event) => { await addSelectionAsPlace(); if (!event.detail) element("searchInput").focus(); };
  element("creditsButton").onclick = () => mapView.openCredits();
  setUpSearch();
  renderStatus();

  mapView = createMapView("map", {
    onSelect: (latitude, longitude) => { if (tiles) selectPoint(latitude, longitude, "", false); },
    onPoint: (latitude, longitude, x, y) => { if (tiles) showTooltip(latitude, longitude, x, y); },
    onPointLeft: () => { element("tooltip").hidden = true; mapView.revealMarkers(0, 0, -1, true); },
    onMoved: () => { drawHexagons(false); lookForLargeTilesSoon(); },
    onMoving: drawWhileMoving,
    onBackground: (isAvailable) => { backgroundAvailable = isAvailable; if (!isAvailable) showFinderNote("The background map is not answering. Everything else works; search for a place to find your way.", true); },
  });

  renderTrials(); renderCoarseNote(); placePanelParts(); narrowScreen.addEventListener("change", placePanelParts);
  addEventListener("hashchange", () => { const before = trial.choices; readTrials(); trialsChanged(before, true); if (searchIsReady && new URLSearchParams(location.hash.slice(1)).has("trials")) tellTrials(); });
  if (isEverywhere()) {
    mapView.map.setMinZoom(settings.everywhereLeastZoom);
    if (!choice.afterStart) showAllCountries();
    downloadJson("overview.json").then((outlines) => { overview = outlines; setCountryState(Object.keys(outlines).filter((key) => !countryStates[key]), "waiting"); }).catch(() => { /* the shapes are a convenience */ });
  }
  onTrickling((isTrickling) => { pageTrickles = isTrickling; renderStartNote(); });
  manifest = await loadManifest();
  // The walking tables hold station numbers; they are only right together with the stations file they were built for.
  if (manifest.tiles.stations_identifier !== manifest.stations.identifier || manifest.footpaths.stations_identifier !== manifest.stations.identifier)
    throw new Error("The data files of this site do not belong together (stations and walking tables). Nothing was calculated.");
  if (choice.keys.length || isEverywhere()) {
    countryIndex = await loadCountryIndex(manifest);
    if (countryIndex && choice.afterStart) for (const key of choice.afterStart.withoutSets || []) countryIndex.setsLeftOut.add(key);
    await loadOutlinesAt(countryIndex, keptPlacePoints());
    const keysOfPlaces = [...new Set(keptPlacePoints().map(([latitude, longitude]) => countryAt(countryIndex, latitude, longitude)).filter(Boolean))];
    if (isEverywhere() && !countryIndex) choice.keys = [];
    else if (isEverywhere() && holdsAllCountries()) choice.keys = Object.keys(countryIndex.countries);
    else if (isEverywhere() && !countriesClosed.length) {
      // Short of memory: the countries chosen or loaded before, those with a place, and those near a place.
      choice.keys = [...new Set([...choice.keys, ...keysOfPlaces])];
      choice.keys.push(...await keysNearby(keptPlacePoints(), choice.keys));
    }
    // More than the engine can count: the largest countries without a place stay away.
    if (isEverywhere()) for (let plan = describeCountries(countryIndex, choice.keys, manifest, false); plan && !plan.fitsEngine;) {
      const spare = choice.keys.filter((key) => !keysOfPlaces.includes(key)).sort((one, other) => countryIndex.countries[other].stations.count - countryIndex.countries[one].stations.count)[0];
      if (!spare) break;
      choice.keys = withoutCountry(countryIndex, choice.keys, spare); plan = describeCountries(countryIndex, choice.keys, manifest, false);
    }
    for (const [latitude, longitude] of keptPlacePoints()) fineAtStart.add(countryAt(countryIndex, latitude, longitude));
    const describe = (keys) => describeCountries(countryIndex, keys, manifest, (key) => countriesAreFine() && fineAtStart.has(key));
    let planned = describe(choice.keys);
    // Countries that only the link names, and too many for this device: the page asks first. What the visitor chose stays on.
    // With all countries on, a device that does not hold them all is asked the same way about those of its places that are too large.
    if (planned && planned.fitsEngine && !choice.afterStart && !(isEverywhere() && holdsAllCountries())) {
      const chosen = describe(isEverywhere() ? choice.keys.reduce((kept, key) => (memoryWarning(describe([...kept, key]).keys, "") ? kept : [...kept, key]), []) : choice.chosen), before = chosen ? chosen.keys : [];
      const text = planned.keys.some((key) => !before.includes(key)) ? memoryWarning(planned.keys, isEverywhere() ? " So not everything is loaded yet." : " So what the link asks for is not switched on yet.") : "";
      if (text) { linkWaits = { keys: planned.keys, hash: location.hash, text }; planned = chosen; }
    }
    if (planned && !planned.fitsEngine) showFinderNote("The countries chosen have more trips a day together than this page can hold. It runs with Germany alone.", true);
    else if (!planned && isEverywhere() && countryIndex) { /* a device short of memory: the others follow when a place in them is picked */ }
    else if (!planned && !linkWaits) showFinderNote("The other countries are not available at the moment. The page runs with Germany alone.", true, { label: "Try again", run: () => location.reload() });
    // The address loses the names of the countries when no list goes with them: the choice is kept as if made in the panel.
    else if (planned) { if (!linkInAddress() && !linkWaits && !isEverywhere()) keepCountryChoice(planned.keys); markFineBusy(false); countries = planned; markFineBusy(true); }      // the mark changes from the tiles to the countries
  }
  renderAbout();
  // The results kept by earlier visits. When the kept places lack theirs, an engine loads its timetable while the page loads the tiles.
  const storeOpening = openResultStore(dataVersionOf(manifest), () => {
    renderStoredNote();
    // A result that had left the memory while it waited to be packed is asked for again. When its file is written before an engine
    // has begun with it, nothing is left to calculate and no engine reports back: the page takes the file from here.
    if (calculations && !combining && !foregroundComplete && state.places.length && !calculations.state.running && !calculations.openCount()) refreshValuesSoon();
  });
  let engineAhead = null;
  storeOpening.then((opened) => { const view = viewToCalculate(opened); if (view) engineAhead = prepareEngine(manifest, view.kindOfDay, view.ticketMode, countries); });
  const countryCount = 1 + (countries ? countries.keys.length : 0);
  let readyCount = 0;
  loadingText = "Loading the tiles of Germany…"; if (isEverywhere()) renderLoadedCount(0, countryCount); else renderStatus();
  tiles = await loadTiles(manifest, (fraction) => { if (isEverywhere()) return; loadingText = "Loading the tiles of Germany… " + Math.round(fraction * 100) + "%"; renderStatus(); }, tileSetOfVisit);
  if (isEverywhere()) { setCountryState([HOME_KEY], "ready"); renderLoadedCount(++readyCount, countryCount); }
  if (countries) {
    const names = countryNames(countries.keys);
    let homeTiles = tiles;
    for (let isLoaded = false; countries && !isLoaded;) try {
      canonicalStations = await loadCanonicalStations(countries);
      tiles = await addCountryTiles(homeTiles, countries, canonicalStations, (fraction, key) => { if (isEverywhere()) { if (key) { setCountryState([key], "ready"); renderLoadedCount(++readyCount, countryCount); } return; } loadingText = "Loading the tiles of " + names + "… " + Math.round(fraction * 100) + "%"; renderStatus(); });
      // A place so near the border that the simplified outline gives it to the neighbour.
      const lacking = new Set(keptPlacePoints().map(([latitude, longitude]) => countryWithLargeTilesAt(tileAt(tiles, latitude, longitude))).filter(Boolean));
      if (lacking.size) {
        const next = describeCountries(countryIndex, countries.keys, manifest, (key) => fineAtStart.has(key) || lacking.has(key));
        tiles = (await refineCountryTiles(tiles, countries, next, canonicalStations, () => {})).tiles; countries = next;
      }
      mapView.showCredits(allCredits());
      isLoaded = true;
    } catch (error) {
      const set = setThatFailed(failureText(error)), isFineNow = new Set(countries.parts.filter((part) => part.isFine).map((part) => part.key));
      if (set) { if (engineAhead) engineAhead.worker.terminate(); engineAhead = null; countryIndex.setsLeftOut.add(set); countries = describeCountries(countryIndex, countries.keys, manifest, (key) => isFineNow.has(key)); continue; }
      const keys = countries.keys;
      if (engineAhead) engineAhead.worker.terminate();
      engineAhead = null; markFineBusy(false); countries = canonicalStations = null; tiles = homeTiles; markFineBusy(true);
      showFinderNote(names + " could not be loaded" + (isDownloadFailure(error) ? ": the connection kept breaking off" : " (" + failureText(error) + ")") + ". The page runs with Germany alone.", true, { label: "Try again", run: () => switchCountries(keys) });
    }
    homeTiles = null;                  // frees Germany's tiles as they were alone
  }
  renderAbout();
  restore();
  accumulator = createAccumulator(tiles.count);
  // If the device closed the page in the middle of a long list (no memory left), the mark is still there: do not run into it again.
  let markKept = false;
  try { markKept = sessionStorage.getItem(LONG_RUN_MARK) === "yes"; sessionStorage.removeItem(LONG_RUN_MARK); } catch (error) { /* no session storage */ }
  heldBack = markKept && state.places.length > settings.placesNamedPerTile;
  const markLongRun = (isRunning) => { try { if (isRunning) sessionStorage.setItem(LONG_RUN_MARK, "yes"); else sessionStorage.removeItem(LONG_RUN_MARK); } catch (error) { /* no session storage */ } };
  addEventListener("pagehide", () => { markLongRun(false); markFineBusy(false); try { sessionStorage.removeItem(PREPARATION_MARK); } catch (error) { /* no session storage */ } });
  // The same for the background work: if the page was closed under it, it does not start by itself again in this tab.
  try { preparationClosedPage = sessionStorage.getItem(PREPARATION_MARK) === "yes"; sessionStorage.removeItem(PREPARATION_MARK); } catch (error) { /* no session storage */ }
  store = await storeOpening;
  calculations = createCalculations(manifest, tiles, store, () => {
    if (countries && setThatFailed(calculations.state.failure)) { startWithoutSet(setThatFailed(calculations.state.failure)); return; }
    renderStatus(); renderCalculations(); renderStartNote();
    if (!calculations.state.running && !calculations.openCount()) batchTotal = 0;
    markLongRun(Boolean(calculations.state.running) && !calculations.state.running.background && batchTotal > settings.placesNamedPerTile);
    const busyNow = Boolean(calculations.state.running) && !calculations.state.running.background; if (busyNow !== fineIsBusy) markFineBusy(busyNow);
    if (preparation) renderPreparation();
    const finishedCount = calculations.state.finishedCount; if (finishedCount !== start.finishedSeen) { start.finishedSeen = finishedCount; refreshValues(); }
    // Tiles in view sent ahead by a calculation (view first) are shown at once.
    const broughtCount = calculations.state.broughtIntoMemoryCount; if (broughtCount !== start.broughtSeen) { start.broughtSeen = broughtCount; renderSelection(); }
    const partialCount = calculations.state.partialCount; if (partialCount !== start.partialsSeen) {
      start.partialsSeen = partialCount;
      // Painted at once when it is the first picture or the only calculation open (one place added). In the middle of a
      // list the picture changes with every place anyway; there the tiles sent ahead join the next painting.
      // The coarse preview that follows the tiles in view changes nothing in view: it is taken in without painting.
      if (!combining && (!tileValues || calculations.openCount() <= 1)) showValues(Boolean(tileValues) && calculations.state.partialAfterView);
    }
  }, countries, engineAhead, () => trialChoice("engines"));
  calculations.setFirstTilesSource(tilesToDoFirst);
  loadingText = ""; loadingShare = null; renderStartNote(); markFineBusy(false);
  setUpLists(); renderSwitches(); renderDayparts(); renderPlaces(); renderLists(); renderMarkers(); renderCalculations(); renderStoredNote(); renderStatus(); renderCountries();
  sayWhichSetsAreMissing();
  if (linkWaits) showFinderNote(linkWaits.text, true, { label: isEverywhere() ? "Load anyway" : "Switch on anyway", run: () => switchCountries(linkWaits.keys, null, linkWaits.hash, { goAhead: true }) });
  // A link to a ready-made list is opened before anything is calculated; otherwise the lists are fetched on the side.
  const linked = linkInAddress(), listsLoaded = loadPrestoredLists().catch(() => { /* the page works without them */ });
  if (tileSetOfVisit === "coarse") await listsLoaded;        // the coarse set finds the ready-made results through the lists
  if (linked) { await listsLoaded; if (openLinkedList(linked)) { persist(); renderSwitches(); renderDayparts(); renderPlaces(); renderMarkers(); } }
  addressFollows = true; renderLists();
  listsLoaded.then(() => renderLists());
  refreshValues();
  const before = choice.afterStart;
  if (before && before.centre) {
    // The page has started again for another choice of countries: the same part of the map, the same point.
    mapView.map.jumpTo({ center: [before.centre.longitude, before.centre.latitude], zoom: before.zoom });
    if (before.panelIsOpen) { element("panel").classList.remove("collapsed"); element("panelHeader").setAttribute("aria-expanded", "true"); }
    if (before.selection && isInUse(before.selection.latitude, before.selection.longitude)) selectPoint(before.selection.latitude, before.selection.longitude, before.selection.name, false);
  } else if (state.places.length) mapView.map.fitBounds(placesBounds(), { padding: 80, maxZoom: 9, duration: 0 });
  showPictureOfLastVisit();
  if (isEverywhere()) {
    // Those that are not loaded stay paler than the tiles.
    const here = [HOME_KEY, ...(countries ? countries.keys : [])];
    setCountryState(here, "drawn"); setCountryState(Object.keys(countryIndex ? countryIndex.countries : {}).filter((key) => !here.includes(key)), "waiting");
  }
  globalThis.germanyTravelTimes = { countries: () => countries, countryIndex: () => countryIndex, switchCountries, homePreviewShown, state, settings, get tiles() { return tiles; }, isRefining: () => refining || Boolean(refinement), manifest, calculations, colourOf, preparation: () => preparation, allKept: () => !store || (store.singlesOpen() === 0 && !sumWaiting && (accumulator.placeCount < 2 || accumulator.isFromFile || (sumKept === sumsSignature() && store.has(sumNameOf(sumKept))))), sumsAreKept: () => Boolean(store && accumulator.placeCount && sumKept === sumsSignature() && store.has(sumNameOf(sumKept))), viewsReady: () => ALL_VIEWS.filter(viewIsReady).length, isComplete: () => foregroundComplete, tileAt: (latitude, longitude) => tileAt(tiles, latitude, longitude),
    valueOfTile: (tile) => (tileValues ? tileValues[tile] : null), hourlyMinutes: (placeNumber, tile) => { const job = countedJobs[placeNumber], hours = job && (calculations.hoursInMemory(job, tile) || (calculations.watched.tile === tile && calculations.watched.hours.get(calculations.keyOf(job)))); return hours ? Array.from(hours) : null; },
    store, allValues: () => tileValues, fairnessValues: () => fairnessValues, acrossShown, savingAt, framed: () => framed, colouring: () => ({ numbers: filteredTiles(), colours: shownColours() }), tilesAhead: () => tilesAheadCount, tilesNotYet: () => (tilesNotYet ? tilesNotYet.reduce((sum, mark) => sum + mark, 0) : 0), tilesInViewFirst,
    placeTimesHeld: () => placeTimes.count, countedPlaces: () => countedJobs.length, shares: () => Array.from(shares || []), isCombining: () => combining,
    drawsBy: () => (graphics ? "graphics" : "canvas"), graphicsFailure: () => graphicsFailure, graphicsStatistics: () => graphics && graphics.statistics, shownPicture,
    showsLastPicture: () => Boolean(pictureOfLastVisit()), pictureIsKept: () => Boolean(pictureKeptAs) && pictureKeptAs === pictureName(),
    drawn: () => drawn, map: mapView.map, linkToShownList, tileAtPoint: (latitude, longitude) => tileAt(tiles, latitude, longitude), isReady: () => searchIsReady, trialChoice, tileSetOfVisit: () => tileSetOfVisit, lastPaintMilliseconds: () => lastPaintMilliseconds,
    // names the picture as it is painted: equal texts mean equal pixels
    pictureMark: () => { const canvas = shownPicture(), pixels = new Uint32Array(canvas.data.buffer); let mark = 7; for (let at = 0; at < pixels.length; at++) mark = Math.imul(mark ^ pixels[at], 16777619); return canvas.width + "x" + canvas.height + ":" + (mark >>> 0); },
    // share of the hexagon picture that is painted (for the checks)
    colourNumberAt: (latitude, longitude) => { const number = colouredTiles ? colouredTiles[tileAt(tiles, latitude, longitude)] : -1; return number === NOT_YET_NUMBER ? "not yet" : number; },
    paintedShare: () => { const pixels = shownPicture().data; let painted = 0, looked = 0; for (let at = 3; at < pixels.length; at += 4 * 97) { looked++; if (pixels[at] > 0) painted++; } return painted / looked; }, backgroundAvailable: () => backgroundAvailable };
  setTimeout(searchCanStart, 4000);                                         // should that list be slow, the search does not wait for it
  // The list of countries is asked for only now when none is in use, so that it holds nothing up.
  (countryIndex ? Promise.resolve(countryIndex) : loadCountryIndex(manifest)).then((index) => {
    countryIndex = index; renderCountries(); searchCanStart();              // from here on the search knows every country
    // Only now the countries have names.
    if (countriesClosed.length) showFinderNote(isEverywhere() ? "This device ran short of memory. A country now loads when you pick a place in it." : "This device closed the page while it worked with " + countryNames(countriesClosed) + ". It now runs with Germany alone; see Countries.", true);
    removeOutdatedDataFiles(manifest, index ? countryFilesOf(index) : null);
  });
  loadStations(manifest, countries, canonicalStations).then((loaded) => { stations = loaded; if (state.selection && !state.selection.named) { state.selection.name = nameOfTile(state.selection.tile); renderSelection(); } }).catch(() => { /* names are a convenience */ });
}
// All countries between the panels.
function showAllCountries() {
  const isNarrow = innerWidth <= 700, side = element("side").getBoundingClientRect();
  mapView.map.fitBounds(settings.everywhereBounds, { padding: isNarrow ? { top: 60, bottom: 10, left: 6, right: 6 } : { top: 10, bottom: 10, left: Math.max(10, Math.round(side.right - element("map").getBoundingClientRect().left) + 10), right: 50 }, duration: 0 });
  // On a phone the height is more than enough: the southern edge goes down to the legend, so that no other continent fills the rest.
  if (isNarrow) mapView.map.panBy([0, mapView.map.project([settings.everywhereBounds[0][0], settings.everywhereBounds[0][1]]).y - (element("map").clientHeight - 125)], { duration: 0 });
}
function placesBounds() {
  let west = 180, east = -180, south = 90, north = -90;
  for (const place of state.places) { const latitude = tiles.latitudeE7[place.tile] / 1e7, longitude = tiles.longitudeE7[place.tile] / 1e7; west = Math.min(west, longitude); east = Math.max(east, longitude); south = Math.min(south, latitude); north = Math.max(north, latitude); }
  return [[west - 0.6, south - 0.4], [east + 0.6, north + 0.4]];
}

start().catch((error) => {
  markFineBusy(false);                 // nothing runs any more: starting again must not look like a page the device closed
  loadingText = ""; renderStatus(); element("statusLine").textContent = "The page could not start";
  showFailure("The page could not start: ", error);
});
