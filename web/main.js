// The page: places, switches, dayparts, search, and the wiring between the map, the calculations and the colours.
import { spotPicture } from "./spotpicture.js";
import { borderOfPicture } from "./beforeline.js";
import { settings, KINDS_OF_DAY, DIRECTIONS, TICKET_MODES, TICKET_PAGE, TRIALS, ACROSS_PLACES } from "./settings.js";
import { compareNumbersOf, compareBordersAt, COMPARE_BUTTON, COMPARE_BUTTON_AGAIN, COMPARE_END, compareSentence, COMPARE_COLOURS } from "./compare.js";
import { FAIRNESS_BORDERS, FAIRNESS_CHOICES, FAIRNESS_COLOURS, FAIRNESS_SENTENCES, NO_FAIRNESS, averageOf, fairnessNumbersOf, fairnessOf, fairToAllOf } from "./fairness.js";
import { windowNumbersOf, WINDOW_CHOICES, WINDOW_COLOURS, WINDOW_LABELS, WINDOW_SPAN, windowWidth } from "./window.js";
import { DOWNLOAD_FAILED, dataFilesOf, download, downloadJson, fetchDataFile, keepOnlyDataFiles, loadManifest, onTrickling } from "./data.js";
import { allTowns, largerTowns } from "./towns.js";
import { loadCountryIndex, countryFilesOf, expiredCountries, countryAt, loadOutlinesAt, describeCountries, loadCanonicalStations, countriesApart, groupOfStations } from "./countries.js";
import { hourShares, minutesOfTile, colourOf, rangeOf, colourNumbersOf, COLOUR_LIST as ALL_COLOURS, FIELD_ENDS, COLOUR_RANGES, minutesText, NO_CONNECTION_COLOUR } from "./combine.js";
import { createRegionMap, isPhoneDevice } from "./regionmap.js";
import { timetableMark } from "./regions.js";
import { openRegions, setsInFailure, startWithoutSets, takeStartWithout } from "./regionsets.js";
import { createMapView, CREDITS, GERMAN_CREDITS } from "./mapview.js";
import { search, loadStations, loadTrainStations, placeNameOf, townMeant } from "./search.js";
import { slowLine, slowMinutes, slowPartsOf, spentLines, spentMinutes } from "./slow.js";
import { lastThereBy, secondsIn, sunAt } from "./daylight.js";
import { clock, lastSameDay, overnightWords } from "./overnight.js";
import { goodFor, goodForWords } from "./purpose.js";
import { rarity, roundKilometres, unusualTime, usualWords } from "./usual.js";
import { limitOf, limitRow, limitsLine, LIMITS_HINT } from "./limits.js";
import { followRestingFinger } from "./slide.js";
import { KNOWN_GAPS, TOWNS_WITHOUT_BUSES, TOWNS_PERHAPS_WITHOUT_BUSES, townWithoutBuses, TICKET_COUNTRIES } from "./coverage.js";
import { setUpPrinting } from "./printing.js";
import { GUIDES, drawStrip, lackingFor, placesOfGuide } from "./trialguide.js";
import { loadSourceOutlines, sourcesInWords, sourcesSeen, writeSources } from "./sources.js";

const element = (identifier) => document.getElementById(identifier);
const DEFAULT_DAYPARTS = [
  { name: "Morning", hours: [6, 7, 8, 9], weight: 2 }, { name: "Day", hours: [10, 11, 12, 13, 14, 15], weight: 1 },
  { name: "Evening", hours: [16, 17, 18, 19], weight: 2 }, { name: "Night", hours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5], weight: 0 },
];                                   // the night has weight 0: "Overall" leaves it out until the visitor gives it a weight
// The parts of the day as they were until 23 December 2026, with the night counted. Whoever never changed them gets those of today.
const EARLIER_DAYPARTS = DEFAULT_DAYPARTS.map((daypart) => (daypart.name === "Night" ? Object.assign({}, daypart, { weight: 1 }) : daypart));
const sameDayparts = (one, other) => one.length === other.length && one.every((daypart, index) => daypart.name === other[index].name && daypart.weight === other[index].weight && [...daypart.hours].sort().join() === [...other[index].hours].sort().join());
const state = { places: [], direction: "from", kindOfDay: "weekday", ticketMode: "all", filterMinutes: 0, prepareViews: null, dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1, selection: null, ownLists: [], awayPlaces: [] };   // awayPlaces: kept places in a country that is not switched on, as they were kept
// regionMap: what works out the tiles in view (regionmap.js). tiles: its tiles by number, null until they can be named.
let manifest = null, tiles = null, stations = null, regionMap = null, mapView = null;
let countedJobs = [], shares = null, drawn = null;
let loadingText = "Loading…", loadingShare = null, finderNoteTimer = null;
let batchTotal = 0;
let prestoredLists = [], heldBack = false;
// The countries besides Germany: what the site offers, their files (countries.js: describeCountries), and the station numbers.
let countryIndex = null, countries = null, canonicalStations = null;
// A kind of day or a ticket that was kept or linked and that this page does not offer at the moment. It stays kept, and in the link, until the
// visitor chooses another: { kindOfDay, ticketMode }.
const setAside = {};
function takeChoice(name, options, value, standard) {
  const isKnown = options.some((option) => option.key === value);
  if (isKnown) state[name] = value; else if (standard) state[name] = standard;
  if (!isKnown && typeof value === "string" && /^[a-z]{1,40}$/.test(value)) setAside[name] = value; else delete setAside[name];
}
const LONG_RUN_MARK = settings.storageKey + "-long-run";

// ---------------------------------------------------------------------------------------------------------------------
// What the visitor has set, kept in this browser only.

// Trial "now": a part of the day for the moment, always the last one, and what was chosen before it. Clock and day are those of the timetables.
let beforeNow = null;
const nowPart = () => state.dayparts.find((daypart) => daypart.isNow) || null;
function momentNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(Date.now() + 15 * 60000)).map((part) => [part.type, part.value]));
  return { hour: Number(parts.hour), kindOfDay: { Fri: "friday", Sat: "saturday", Sun: "sunday" }[parts.weekday] || "weekday" };
}
// Takes the moment away again. What was set before comes back, except what the visitor chooses instead.
function endNow(isKindKept) {
  if (!nowPart()) return;
  state.dayparts = state.dayparts.filter((daypart) => !daypart.isNow); state.activeDaypart = beforeNow.activeDaypart;
  if (!isKindKept) state.kindOfDay = beforeNow.kindOfDay;
  beforeNow = null;
}
function startNow() {
  endNow();
  const { hour, kindOfDay } = momentNow();
  beforeNow = { kindOfDay: state.kindOfDay, activeDaypart: state.activeDaypart };
  state.dayparts = [...state.dayparts, { name: "leaving " + hour + ":00\u2013" + (hour + 1) + ":00", hours: [hour], weight: 1, isNow: true }];
  state.activeDaypart = state.dayparts.length - 1; state.kindOfDay = kindOfDay;
}
// Whoever comes back to the page later gets the hour that runs then.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !nowPart()) return;
  const { hour, kindOfDay } = momentNow();
  if (nowPart().hours[0] !== hour || state.kindOfDay !== kindOfDay) { startNow(); renderDayparts(); switchesChanged(); }
});
// The visitor's own lists are kept a second time by themselves: a tab that still shows the page from before an update writes the whole of its old knowledge over
// the first place, without the mark listsApart. Then the lists kept apart count, and what that tab may have saved itself is added.
const LISTS_KEPT = settings.storageKey + "-lists";
function keptLists(kept) {
  const first = kept && Array.isArray(kept.lists) ? kept.lists : []; let apart = null;
  try { apart = JSON.parse(localStorage.getItem(LISTS_KEPT) || "null"); } catch (error) { /* only the first place */ }
  if (!Array.isArray(apart) || kept && kept.listsApart) return first;
  return [...apart, ...first.filter((list) => list && !apart.some((other) => other.name === list.name))];
}
const isSameTab = () => { try { return Boolean(sessionStorage.getItem(settings.storageKey)); } catch (error) { return false; } };
let example = null;                                      // trial "example": the place shown as an example; it is never kept, and the first own place takes its seat
// The visitor's own places and choices, as they are kept.
const ownNow = () => ({ places: state.places.filter((place) => place !== example).map(keptPlace).concat(state.awayPlaces),
  direction: state.direction, kindOfDay: setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode: setAside.ticketMode || state.ticketMode, filterMinutes: playing ? playing.before : state.filterMinutes, prepareViews: state.prepareViews, across: acrossPlaces, dayparts: state.dayparts.filter((daypart) => !daypart.isNow), nightApart: true, activeDaypart: (beforeNow || state).activeDaypart });
let guided = null;                                       // while a trial shows itself with example places: { own: what the visitor had, and what is kept meanwhile, view }
function persist() {
  try { sessionStorage.setItem(settings.storageKey, "here"); } catch (error) { /* no storage: the slider starts at "all" */ }
  try {
    const lists = tiles ? state.ownLists.map((list) => ({ name: list.name, places: list.isAway ? list.places : list.places.map(keptPlace) })) : state.ownLists;
    localStorage.setItem(LISTS_KEPT, JSON.stringify(lists));
    localStorage.setItem(settings.storageKey, JSON.stringify({ ...(guided ? guided.own : ownNow()), lists, listsApart: true }));
  } catch (error) { /* storage is switched off: the page works, it only forgets */ }
  if (undoable && undoable !== listsAndPlaces()) { undoable = null; showFinderNote(""); }
  followAddress();
  try { localStorage.setItem(settings.storageKey + "-address", location.hash); } catch (error) { /* only the note about changed hours needs it */ }
}
// Whether this browser wrote the address itself: then it is the visitor's own page again, not a link from somebody.
const isOwnAddress = () => { try { return localStorage.getItem(settings.storageKey + "-address") === location.hash; } catch (error) { return false; } };
// A place as it is kept in the browser: the id of the cell of resolution 8 around it, its name, its weight and its point (the
// middle of its tile). What visitors kept before the fine tiles came has no point; the middle of that cell then stands for it.
// near: the town and the district of a place that was found as an address or a street, for what is passed on (namesToShare). It stays on this device.
// near.isTapped: a spot chosen on the map, which is called after its nearest stop; a picture says the nearest known town instead.
// apart: what the search has said about it, { name, and town, region or near }, so that two places of one name can say where they are (tellNamesakesApart).
const apartOfKept = ({ apart }) => { const said = apart && ["name", "town", "region", "near"].filter((key) => typeof apart[key] === "string").map((key) => [key, apart[key].slice(0, 80)]); return said && said.length ? { apart: Object.fromEntries(said) } : {}; };
// limit (trial "limits"): the longest trip the place accepts, in minutes. It stays on this device too: no link carries it.
const nearOf = ({ near, apart, limit }) => ({ ...apartOfKept({ apart }), ...(limitOf({ limit }) ? { limit } : {}), ...(near && near.isTapped === true ? { near: { isTapped: true } } : near && typeof near.town === "string" && near.town ? { near: { town: near.town.slice(0, 80), district: String(near.district || "").slice(0, 80) } } : {}) });
function keptPlace(place) {
  const { identifierText, name, weight } = place, tile = place.tile >= 0 ? place.tile : tiles.ofIdText(identifierText);
  return tile < 0 ? { identifierText, name, weight, ...nearOf(place) } : { identifierText: tiles.parentText(tile), name, weight, point: tiles.point(tile), ...nearOf(place) };
}
const hasKeptPoint = (kept) => Boolean(kept) && Array.isArray(kept.point) && kept.point.length === 2 && kept.point.every(Number.isFinite);
// The point of a kept place as [latitude, longitude], or null.
function pointOfKept(kept) {
  if (hasKeptPoint(kept)) return [kept.point[0] / 1e7, kept.point[1] / 1e7];
  if (!kept || typeof kept.identifierText !== "string" || !/^[0-9a-f]{15,16}$/.test(kept.identifierText)) return null;
  try { return globalThis.h3.cellToLatLng(kept.identifierText); } catch (error) { return null; }
}
const tileOfKept = (kept) => { const point = pointOfKept(kept); return point ? tiles.at(...point) : -1; };
const placeOfKept = (kept, tile) => ({ identifierText: tiles.idText(tile), tile, name: String(kept.name || "Place").slice(0, 80), weight: Number(kept.weight) >= 0 ? Number(kept.weight) : 1, ...nearOf(kept) });
// The points of the places kept in this browser, those of the map and of the visitor's own lists. onlyOnMap: without the lists.
function keptPlacePoints(onlyOnMap) {
  try {
    const kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null") || {};
    return [kept.places, ...(onlyOnMap ? [] : keptLists(kept)).map((list) => list && list.places)].flatMap((places) => (Array.isArray(places) ? places : [])).map(pointOfKept).filter(Boolean);
  } catch (error) { return []; }
}
function listsOfKept(kept) {
  const lists = [];
  for (const list of keptLists(kept)) {
    // A list with places in a country that is not switched on stays as it was kept; loadList takes what it can.
    if (list.name && Array.isArray(list.places) && list.places.some((place) => tileOfKept(place) < 0 && hasKeptPoint(place))) { lists.push({ name: String(list.name).slice(0, 60), places: list.places, isAway: true }); continue; }
    const places = (Array.isArray(list.places) ? list.places : []).map((place) => [place, tileOfKept(place)]).filter(([, tile]) => tile >= 0).map(([place, tile]) => { const { identifierText, name, weight } = placeOfKept(place, tile); return { identifierText, name, weight, ...nearOf(place) }; });
    if (places.length && list.name) lists.push({ name: String(list.name).slice(0, 60), places });
  }
  return lists;
}
// The lists belong to the browser, not to one tab: what another tab has saved is taken over before this one keeps anything again. Its places and its view stay.
let listsAreRead = false;
async function takeListsOfOtherTabs() {
  if (!listsAreRead) return;
  const take = () => { try { const kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null"); if (kept) { state.ownLists = listsOfKept(kept); renderLists(); } } catch (error) { /* no storage */ } };
  take(); await tiles.bring(keptPlacePoints()).catch(() => {}); take();                     // at once, and again when the tiles of its places are known
}
addEventListener("storage", (event) => { if (event.key === settings.storageKey) takeListsOfOtherTabs(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") takeListsOfOtherTabs(); });      // a sleeping tab hears nothing
function restore() {
  let kept = null; listsAreRead = true;
  try { kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null"); } catch (error) { /* nothing kept */ }
  if (!kept) return;
  state.ownLists = listsOfKept(kept); takeOwn(kept, isSameTab());
}
// Takes places and choices as ownNow() gives them. withFilter: the slider "Show tiles" too.
function takeOwn(kept, withFilter) {
  for (const place of Array.isArray(kept.places) ? kept.places : []) {
    const tile = tileOfKept(place);
    if (tile < 0 && hasKeptPoint(place)) state.awayPlaces.push(place);              // outside the countries of this map
    if (tile >= 0) state.places.push(placeOfKept(place, tile));
  }
  if (DIRECTIONS.some((direction) => direction.key === kept.direction)) state.direction = kept.direction;
  takeChoice("kindOfDay", KINDS_OF_DAY, kept.kindOfDay); takeChoice("ticketMode", TICKET_MODES, kept.ticketMode);
  if (["longest", ...Object.keys(FAIRNESS_SENTENCES)].includes(kept.across)) acrossPlaces = kept.across;
  // The slider "Show tiles" comes back in the same tab only: on another day a map that is mostly grey looks broken.
  if (withFilter && kept.filterMinutes > 0 && kept.filterMinutes <= 1440) state.filterMinutes = Math.round(kept.filterMinutes);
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
// ON TRIAL (alone): the map of one of the visitor's places alone, until "All" is pressed again. Only for looking: nothing of it is kept, and results prepared for other views stay those of all places.
let alone = null;
const MOST_FOR_ALONE = 6;
const mayBeAlone = () => trialChoice("alone") === "on" && state.places.length > 1 && state.places.length <= MOST_FOR_ALONE;
const placeAlone = () => (alone && mayBeAlone() && state.places.includes(alone) ? alone : null);
// Trial "front": a line where two of the places travel equally long; on either side stands who travels longer. The times are taken every few
// pixels and smoothed, so that single tiles do not fray the line. Weights play no part: it is about each one's own trip.
const FRONT_STEP = 9, FRONT_SMOOTH = 3; let frontTimer = 0, frontText = "", frontKeeps = false, frontPlaces = "", frontView = "", frontNext = "";
const frontName = (job) => { const [first, ...rest] = shortNameOf(nameOfJob(job)).split(", "); if (!first) return "place " + (1 + state.places.findIndex((place) => place.tile === job.tile)); return !rest.length || rest.join(", ") === first ? first : [first, ...rest].join(", "); };
const showsFront = () => trialChoice("front") === "on" && !isComparing() && hasValues() && countedJobs.length >= 2 && countedJobs.length <= 6;
function smoothed(field, wide, high) {
  let from = field;
  for (const [alongX, alongY] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { const into = new Float32Array(from.length);
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { let sum = 0, count = 0;
      for (let step = -FRONT_SMOOTH; step <= FRONT_SMOOTH; step++) { const x2 = x + step * alongX, y2 = y + step * alongY; if (x2 < 0 || y2 < 0 || x2 >= wide || y2 >= high) continue; const one = from[y2 * wide + x2]; if (one === one) { sum += one; count++; } }
      into[y * wide + x] = count > FRONT_SMOOTH ? sum / count : NaN; }
    from = into; }
  return from;
}
function frontNow() {
  const map = mapView.map, frame = map.getContainer(), wide = Math.ceil(frame.clientWidth / FRONT_STEP) + 1, high = Math.ceil(frame.clientHeight / FRONT_STEP) + 1, jobs = countedJobs.slice(), parts = partsThatCount();
  const times = jobs.map(() => new Float32Array(wide * high).fill(NaN)); let lacking = 0, known = 0;
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const { lat, lng } = map.unproject([x * FRONT_STEP, y * FRONT_STEP]), tile = tiles.at(lat, lng); if (!(tile >= 0)) continue; jobs.forEach((job, index) => { const time = times[index][y * wide + x] = regionMap.timeAt(keyOf(job), tile, parts, true); if (time === time) known++; else if (valueAt(tile, true) > 0) lacking++; }); }
  const even = times.map((field) => smoothed(field, wide, high)), lines = [], names = [], toMap = (x, y) => { const { lng, lat } = map.unproject([x * FRONT_STEP, y * FRONT_STEP]); return [lng, lat]; };
  jobs.forEach((job, own) => {
    // Above 0: this place travels longest. Two places share one line, so the second needs none of its own.
    const lead = even[own].map((time, at) => { let other = -Infinity; for (let index = 0; index < jobs.length; index++) if (index !== own) { if (even[index][at] !== even[index][at]) return NaN; other = Math.max(other, even[index][at]); } return time - other; });
    let isCut = false;
    for (let y = 0; y + 1 < high; y++) for (let x = 0; x + 1 < wide; x++) {
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], values = corners.map(([cx, cy]) => lead[cy * wide + cx]); if (values.some((value) => value !== value)) continue;
      const cuts = []; for (let side = 0; side < 4; side++) { const a = values[side], b = values[(side + 1) % 4]; if ((a > 0) === (b > 0)) continue; const share = a / (a - b), [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4]; cuts.push(toMap(ax + share * (bx - ax), ay + share * (by - ay))); }
      if (cuts.length) isCut = true; if (jobs.length === 2 && own) continue; for (let cut = 0; cut + 1 < cuts.length; cut += 2) lines.push([cuts[cut], cuts[cut + 1]]);
    }
    // Its name stands on its side, some steps from the line, as near to the middle of the map as it can.
    if (!isCut) return; let best = Infinity, spot = null; const clear = 6;
    for (let y = clear + 6; y < high - clear - 6; y++) for (let x = clear + 4; x < wide - clear - 4; x++) { if (!(lead[y * wide + x] > 0)) continue; let isClear = true, isNear = false;
      for (let turn = 0; turn < 8; turn++) { const dx = [1, 1, 0, -1, -1, -1, 0, 1][turn], dy = [0, 1, 1, 1, 0, -1, -1, -1][turn]; if (!(lead[(y + dy * 3) * wide + x + dx * clear] > 0)) isClear = false; const far = lead[(y + dy * clear) * wide + x + dx * (clear + 4)]; if (far <= 0) isNear = true; }
      if (!isClear || !isNear) continue; const away = Math.hypot(x - wide / 2, y - high / 2); if (away < best) { best = away; spot = [x, y]; } }
    if (spot) names.push({ at: toMap(...spot), text: "longer " + (state.direction === "to" ? "to " : "from ") + frontName(job) });
  });
  return { lines, names, isLacking: lacking > known / 50 };
}
// Only where that one time is missing (the trial was switched on later, other hours) the times are fetched once and let go again.
function holdFrontTimes(on) { if (frontKeeps === on || document.querySelector("#twoAxes, #toScale")) return; frontKeeps = on; regionMap.keepTimes(on); }
function renderFront() {
  if (!mapView || !regionMap) return; const line = element("legendFront"), clear = () => { if (frontText) { frontText = ""; mapView.setFront([], []); line.hidden = true; } };
  // Of what the page makes small it keeps one time a tile and place, so that a view one comes back to needs nothing again.
  regionMap.keepOneTime(showsFront() ? partsThatCount() : null);
  if (!showsFront()) { clearTimeout(frontTimer); holdFrontTimes(false); frontPlaces = frontView = frontNext = ""; clear(); return; }
  const places = JSON.stringify([countedJobs.map((job) => [keyOf(job), nameOfJob(job)]), partsThatCount()]), { lng, lat } = mapView.map.getCenter(), view = [places, lng, lat, mapView.map.getZoom(), mapView.map.getContainer().clientWidth, mapView.map.getContainer().clientHeight].join();
  if (view === frontView || view === frontNext) return;                                                                 // done, or under way already
  frontNext = view; clearTimeout(frontTimer);
  if (places !== frontPlaces) clear();                                                                                  // a line of other places would be wrong
  frontTimer = setTimeout(() => {
    frontNext = "";
    if (!showsFront() || mapView.map.isMoving() || !regionMap.state.isDone) { renderFront(); return; }
    const { lines, names, isLacking } = frontNow(); if (isLacking && !frontKeeps) { holdFrontTimes(true); renderFront(); return; }
    mapView.setFront(lines, names); frontPlaces = places; frontView = view;
    frontText = lines.length ? countedJobs.length === 2 ? "Line: about equally long for both" : "Line: the longest trip changes here" : "Everywhere in view the same place has the longest trip";
    line.hidden = false; line.classList.toggle("noLine", !lines.length); line.innerHTML = '<span aria-hidden="true"></span> '; line.append(frontText); holdFrontTimes(false);
  }, 180);
}
function renderAlone() {
  let row = element("aloneSwitch"); if (!row) { if (!mayBeAlone()) return; row = document.createElement("div"); row.id = "aloneSwitch"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Times of which place"); element("legendTitle").after(row); }
  row.hidden = !mayBeAlone(); if (row.hidden) return;
  const choices = [[null, "All", "All places"], ...state.places.map((place, index) => [place, shortNameOf(place.name) || String(index + 1), place.name])], now = placeAlone();
  const mark = JSON.stringify(choices.map(([, label, title]) => [label, title]));
  if (row.dataset.mark !== mark) { row.dataset.mark = mark; row.replaceChildren(...choices.map(([, label, title]) => { const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.title = title; return button; })); }
  choices.forEach(([place], number) => { const button = row.children[number]; button.classList.toggle("active", place === now); button.setAttribute("aria-pressed", String(place === now)); button.onclick = () => { if (placeAlone() === place) return; alone = place; refreshValues(); renderLegend(); }; });
}
const shortNameOf = (name) => name.replace(/^(S\+U|S|U) (?=\p{Lu})/u, "").replace(/,? *\b(Hauptbahnhof|Hbf|Bahnhof|Bf)\b.*$/u, "").trim();
const wantedJobs = (view) => (heldBack ? [] : (!view && placeAlone() ? [placeAlone()] : state.places).filter((place) => place.weight > 0 || place === placeAlone()).map((place) => { const job = jobOfPlace(place, view); return !view && place === placeAlone() ? { ...job, weight: 1 } : job; }));

// The name of one calculation: a tile in one view.
const keyOf = (job) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode;
const NOT_YET_NUMBER = ALL_COLOURS.length + 1;       // the colour number of a tile without a value yet (see SHOWN_COLOURS)
// The time of each place, and the map by the longest trip instead of the average: up to a number of places.
let acrossPlaces = "average";
const isSeveralOn = (count) => count > 1 && count <= (regionMap.limits.isPhone ? settings.severalMostPlacesOnPhones : settings.severalMostPlaces);
const partOfHours = (hours, share) => ({ text: [...new Set(hours)].sort((one, other) => one - other).join(), share });
// The night, a part of the day mostly between 23 and 5, has weight 0 at first: "Overall" leaves it out, and the card names
// it by itself. With a weight of its own it counts like any other part.
const isNightPart = (daypart) => daypart.hours.filter((hour) => hour === 23 || hour < 5).length > daypart.hours.length / 2;
const nightsApart = () => state.dayparts.filter((daypart) => !(daypart.weight > 0) && isNightPart(daypart));
// Hours or weights that are not the page's own: then "all hours" or "morning" would say something else than what is shown.
const hoursAreOwn = () => { const part = state.dayparts[state.activeDaypart], usual = part && DEFAULT_DAYPARTS.find((daypart) => daypart.name === part.name), before = state.dayparts.filter((daypart) => !daypart.isNow); return part ? Boolean(usual) && !part.isNow && !sameDayparts([{ ...part, weight: 0 }], [{ ...usual, weight: 0 }]) : !sameDayparts(before, DEFAULT_DAYPARTS) && !sameDayparts(before, EARLIER_DAYPARTS); };
// The hours that count, when they follow each other and count alike: "18:00 to 23:00"; otherwise "".
function hoursInWords() {
  const counted = shares ? [...shares.keys()].filter((hour) => shares[hour] > 0) : [], starts = counted.filter((hour) => !(shares[(hour + 23) % 24] > 0)), clock = (hour) => String(hour).padStart(2, "0") + ":00";
  return starts.length === 1 && counted.every((hour) => Math.abs(shares[hour] - shares[counted[0]]) < 1e-6) ? clock(starts[0]) + " to " + clock((starts[0] + counted.length) % 24) : "";
}
const nightIsApart = () => state.activeDaypart < 0 && Boolean(shares) && !nightCounts() && nightsApart().length > 0;
// The card names the night with the other parts of the day (daypartLineOf); this line is for "Longest trip".
function nightLineOf(tile) {
  if (!nightIsApart() || !longestShown() || valueAt(tile) === null) return "";
  const nights = nightsApart(), parts = nights.map((daypart) => partOfHours(daypart.hours, 1 / nights.length)), times = countedKeys().map((key) => regionMap.timeAt(key, tile, parts));
  return "at night: " + minutesText(times.some((time) => time !== time) ? NaN : Math.max(...times));
}
// The parts of the day that count now, with their shares: together the same as hourShares.
function partsThatCount() {
  if (state.activeDaypart >= 0) { const { hours } = state.dayparts[state.activeDaypart]; return hours.length ? [partOfHours(hours, 1)] : []; }
  const counted = state.dayparts.filter((daypart) => daypart.weight > 0 && daypart.hours.length), sum = counted.reduce((total, daypart) => total + daypart.weight, 0);
  return counted.map((daypart) => partOfHours(daypart.hours, daypart.weight / sum));
}
const countedKeys = () => [...new Set(countedJobs.map(keyOf))];
const placeTimesReady = () => isSeveralOn(wantedJobs().length) && Boolean(shares) && partsThatCount().length > 0;
// The places that are in the value of a tile now: while places come in, not every tile has them all.
const jobsAt = (tile, orShown) => { const keys = new Set(regionMap.countedAt(tile, orShown)); return countedJobs.filter((job) => keys.has(keyOf(job))); };
const longestShown = () => acrossPlaces === "longest" && placeTimesReady();
// Trial "fairness": "fair" (minutes: the average with a penalty for unequal trips) or "fairness" (per cent), else "".
const isFairnessOn = () => trialChoice("fairness") === "on" && placeTimesReady();
const fairnessShown = () => (isFairnessOn() && FAIRNESS_SENTENCES[acrossPlaces] ? acrossPlaces : "");
const acrossChoices = () => (trialChoice("fairness") === "on" ? [...ACROSS_PLACES, ...FAIRNESS_CHOICES] : ACROSS_PLACES);
function fairTimesAt(tile, counted, orShown) {
  const parts = partsThatCount(), times = counted.map((job) => regionMap.timeAt(keyOf(job), tile, parts, orShown)), weights = counted.map((job) => job.weight);
  return { average: averageOf(times, weights), fairness: fairnessOf(times, weights) };
}
// The value of a tile: minutes (NaN: no connection), or null while there is none. orShown: that of the tile drawn there will do.
const valueAt = (tile, orShown) => (regionMap && shares && countedJobs.length ? regionMap.valueAt(tile, orShown) : null);
const hasValues = () => Boolean(regionMap && shares && countedJobs.length);
// "Compare with here": the tile everything is compared with, { tile, latitude, longitude, name }, or null. It is for this visit
// only and is not kept. While that tile has no value (nothing calculated yet, no connection) the map shows travel times.
let here = null;
const hereValue = () => { const value = here ? valueAt(here.tile) : null; return value === null ? NaN : value; };
const isComparing = () => { const value = hereValue(); return value === value; };
// Trial "changes": the tile looked at before the chosen one, { tile, name, ... }, or null. It stays when the card is closed, because on a phone
// the card covers the tiles that somebody wants to tap next. For this visit only.
let tappedBefore = null, tappedLast = null;
// Zoomed out, a finger never hits the same tile twice, and the neighbour can be half an hour better or worse: such a tap stands for no town ("changes" says nothing then).
const TAP_MEANS_A_SPOT_ZOOM = 8, isRoughTap = (selection) => !selection.named && selection.tappedAtZoom < TAP_MEANS_A_SPOT_ZOOM;
function noteTapped(selection) { selection.tappedAtZoom = mapView.map.getZoom(); if (tappedLast && tappedLast.tile !== selection.tile) tappedBefore = tappedLast; tappedLast = selection; }
function compareWith(selection) {
  here = selection ? { tile: selection.tile, latitude: tiles.point(selection.tile)[0] / 1e7, longitude: tiles.point(selection.tile)[1] / 1e7, name: (state.places.find((place) => place.tile === selection.tile) || selection).name.replace(/^Near /, "") } : null;
  mapView.setHere(here); showValues();
  announce(here ? "The map now shows where it is quicker or slower than " + here.name : "Comparison ended. The map shows travel times.");
}
const quickerOrSlower = (difference) => (Math.abs(difference) < 0.5 ? "the same" : minutesText(Math.abs(difference)) + (difference < 0 ? " quicker" : " slower"));
function differenceLine(tile, value) {
  const difference = value - hereValue();
  if (!isComparing() || tile === here.tile || difference !== difference) return "";
  return Math.abs(difference) < 0.5 ? "<b>As quick</b> as " + escapeText(here.name) : "<b>" + quickerOrSlower(difference) + "</b> than " + escapeText(here.name);
}
function renderCompareLegend() {
  const box = element("compareLegend");
  document.body.classList.toggle("comparing", isComparing());
  box.hidden = !here;
  if (!here) { box.textContent = ""; return; }
  if (!box.childElementCount) {
    box.innerHTML = "<div id=\"compareSentence\"></div><div id=\"compareScale\"><div class=\"compareWords\"><span>quicker</span><span>about the same</span><span>slower</span></div><div class=\"legendBar\">" + COMPARE_COLOURS.map((colour) => "<span style=\"background:" + colour + "\"></span>").join("") +
      "</div><div id=\"compareBorders\" class=\"legendEnds\" style=\"justify-content:space-evenly\"></div></div><button id=\"compareEnd\" type=\"button\" class=\"quiet\">" + COMPARE_END + "</button>";
    element("compareEnd").onclick = () => compareWith(null);
  }
  element("compareScale").hidden = !isComparing();
  const border = (minutes) => "<span>" + (Math.abs(minutes) < 60 ? Math.abs(minutes) : Math.abs(minutes) / 60 + " h") + "</span>";
  element("compareBorders").innerHTML = compareBordersAt(hereValue()).map(border).join("");
  element("compareSentence").innerHTML = isComparing() ? compareSentence(escapeText(here.name), countedJobs.map((job) => escapeText(nameOfJob(job))), state.direction === "to", longestShown())
    : valueAt(here.tile) === null ? "Calculating…" : escapeText(here.name) + " takes more than 24 h, so there is nothing to compare with.";
}
// Trial "window": the colours start at the shortest time anywhere, a view one chooses (window.js). A comparison with a chosen tile goes first.
let windowChosen = false;
const windowOffered = () => trialChoice("window") !== "off" && Boolean(shares) && targetOfPlaces().size > 1;
const wantsWindow = () => windowChosen && windowOffered() && fairnessShown() !== "fairness" && !isComparing() && !placesAreApart();
// Until the shortest time is known the map keeps the ordinary colours, and the legend theirs.
// window=area: a button starts the colours at the shortest time of the area in view and holds them there, however the map is moved, until it is
// pressed again: otherwise the colours would swim. { box, mark, value }; value null: other places or hours, not worked out yet.
let areaHeld = null, markInForce = "";
const widthInKilometres = ({ west, east, south, north }) => (east - west) * 111.32 * Math.cos((south + north) * Math.PI / 360);
const isAreaView = () => widthInKilometres(mapView.box(0)) <= settings.widestAreaForColours;
function followArea(mark) {
  if (areaHeld && (trialChoice("window") !== "area" || !wantsWindow())) areaHeld = null;
  if (!areaHeld) return;
  if (areaHeld.mark !== mark) Object.assign(areaHeld, { mark, value: null });
  if (areaHeld.value !== null || markInForce !== mark || !regionMap.isComplete()) return;
  // The same area as long as it is on the map, else the one in view; from too far out the whole map again.
  const view = mapView.box(0), { box } = areaHeld, isInView = box.west >= view.west && box.east <= view.east && box.south >= view.south && box.north <= view.north;
  if (!isAreaView()) { areaHeld = null; return; }
  if (!isInView) areaHeld.box = view;
  const value = regionMap.shortestIn(areaHeld.box); if (value === null) return;
  if (value === Infinity) { areaHeld = null; showFinderNote("No tile in this area reaches all your places."); return; }
  areaHeld.value = value;
}
function renderAreaButtons() {
  const here = element("areaHere"), all = element("areaAll"); if (!here) return;
  const isOffered = trialChoice("window") === "area" && showsWindow() && isAreaView(), view = mapView.box(0), middle = [(view.west + view.east) / 2, (view.south + view.north) / 2], held = areaHeld && areaHeld.box;
  const isSame = held && middle[0] > held.west && middle[0] < held.east && middle[1] > held.south && middle[1] < held.north && Math.abs(Math.log2((view.east - view.west) / (held.east - held.west))) < 0.6;
  here.hidden = !isOffered || Boolean(isSame); here.disabled = !regionMap.isComplete(); all.hidden = !areaHeld;
}
const bestTime = () => { if (areaHeld) return wantsWindow() ? areaHeld.value : null; const best = wantsWindow() ? regionMap.best() : null; return best === Infinity ? null : best; };     // minutes; null while it is not known, or when no tile reaches all places
const showsWindow = () => bestTime() !== null;
// Where the shortest time is looked for: around the places, with some room.
function boxAroundPlaces() {
  const points = wantedJobs().map((job) => tiles.point(job.tile)), room = settings.roomAroundPlacesForBest, latitudes = points.map(([latitude]) => latitude / 1e7), longitudes = points.map(([, longitude]) => longitude / 1e7);
  const [south, north, west, east] = [Math.min(...latitudes), Math.max(...latitudes), Math.min(...longitudes), Math.max(...longitudes)], degrees = room.degrees + room.share * Math.max(north - south, (east - west) * 0.6);
  return { west: west - degrees / 0.6, east: east + degrees / 0.6, south: south - degrees, north: north + degrees };
}
function renderWindowLegend() {
  const box = element("windowLegend"), isShown = showsWindow(), shortest = bestTime(); box.hidden = !isShown;
  document.body.classList.toggle("showsWindow", isShown); if (!isShown) return;
  if (!box.childElementCount) box.innerHTML = "<div class=\"compareWords\"><span>shortest</span><span>longer</span></div><div class=\"legendBar\">" + WINDOW_COLOURS.map((colour, number) => "<span style=\"flex:" + windowWidth(number) + " 1 0;background:" + colour + ";opacity:" + settings.hexagonOpacity + "\"></span>").join("") + "</div><div id=\"windowTimes\"></div><div id=\"areaButtons\"><button id=\"areaHere\" type=\"button\" class=\"quiet\" hidden>Colours for this area</button><button id=\"areaAll\" type=\"button\" class=\"quiet\" hidden>Colours for the whole map</button></div>";   // as the colours look on the map
  [...box.querySelectorAll(".compareWords span")].forEach((one, number) => { one.textContent = (longestShown() ? ["best", "worse"] : ["shortest", "longer"])[number]; });   // "shortest" under "Longest trip" reads like a contradiction
  if (areaHeld) box.querySelector(".compareWords span").textContent += " here";
  element("areaHere").onclick = () => { areaHeld = { box: mapView.box(0), mark: "", value: null }; showValues(); renderLegend(); };
  element("areaAll").onclick = () => { areaHeld = null; showValues(); renderLegend(); };
  renderAreaButtons();
  // Every time stands under its border; the first and the last one end with the bar.
  element("windowTimes").innerHTML = WINDOW_LABELS.map((above, number) => "<span" + (number ? " style=\"left:" + (100 * above / WINDOW_SPAN).toFixed(1) + "%\"" : "") + ">" + minutesText(Math.round(shortest) + above) + "</span>").join("");
}
// Tells the region map how the hours and places become one value and how values become colours, and paints.
function showValues(quietly) {
  if (!regionMap) return;
  if (here && !state.places.length) { here = null; mapView.setHere(null); }
  shares = hourShares(state.dayparts, state.activeDaypart);
  const counted = regionMap.countedInView(); countedJobs = shares ? wantedJobs().filter((job) => counted.has(keyOf(job))) : [];
  const isLongest = longestShown(), fair = fairnessShown(), parts = isLongest || fair ? partsThatCount() : null;
  const shown = { needsEachPlace: isLongest || Boolean(fair), mark: (shares ? shares.join() : "") + (isLongest ? "|longest" : fair ? "|" + fair : ""), shares, longest: isLongest ? { parts } : null, across: fair === "fair" ? { parts, valueOf: fairToAllOf } : null, beside: fair === "fairness" ? { parts, valueOf: fairnessOf } : null, coloursMark: "", coloursOf: colourNumbersOf, keepsOld: trialChoice("waiting") === "faded" };
  const areaMark = JSON.stringify([shown.mark, state.direction, state.kindOfDay, state.ticketMode, [...targetOfPlaces()].map(([key, { weight }]) => key + weight)]); followArea(areaMark);
  shown.summits = showsSummits();                              // their tiles only once the shortest time is known: they would hold up the search for it
  regionMap.setShown(shown);
  if (markInForce !== areaMark) { markInForce = areaMark; if (areaHeld && regionMap.isComplete()) { showValues(quietly); return; } }      // only now does the region map have the values of this choice
  if (wantsSummits()) loadSummits();
  askTimes();
  // A place without its name yet stays loaded: a phone lets go of what is out of view, and the name would never come.
  regionMap.watch([state.selection ? state.selection.tile : -1, here ? here.tile : -1, ...state.places.filter((place) => isCoordinates(place.name)).map((place) => place.tile), ...(trialChoice("changes") === "on" && tappedBefore ? [tappedBefore.tile] : [])]);
  regionMap.seekBest(wantsWindow() ? boxAroundPlaces() : null); const isWindow = showsWindow();
  if (isWindow || isComparing()) setLineBefore([], "");                // these views know no filter, so the line would have no meaning
  const comparedWith = hereValue(), within = filterInForce(), best = bestTime();
  const groupsOfPlaces = countries ? groupsOfCountedPlaces() : null;
  if (groupsOfPlaces) Object.assign(shown, { groupOf: stationGroup, isApart: (group) => groupsOfPlaces.some((one) => one !== group), apartNumber: NOT_YET_NUMBER });
  shown.coloursMark = (groupsOfPlaces ? groupsOfPlaces.join() + "|" : "") + (comparedWith === comparedWith ? "compared with " + comparedWith : "") + (isWindow ? "from " + best : "") + "|" + within;
  // What the last visit's picture depends on besides places, view and data (keptpicture.js); "": it is not shown, nor this one kept. The groups
  // of countries above follow from the places and the data, and are known too late at the start to be part of it.
  shown.pictureMark = isLongest || fair || isWindow || comparedWith === comparedWith ? "" : [FIELD_ENDS.join(), SHOWN_COLOURS.join(), within].join("|");
  shown.coloursOf = (values, beside) => {
    const numbers = fair === "fairness" ? (beside ? fairnessNumbersOf(beside, FAIRNESS_NUMBER, ALL_COLOURS.length - 1) : new Uint8Array(values.length).fill(NOT_YET_NUMBER)) : isWindow ? windowNumbersOf(values, best, NOT_YET_NUMBER + 1 + COMPARE_COLOURS.length) : comparedWith === comparedWith ? compareNumbersOf(values, comparedWith, NOT_YET_NUMBER + 1) : colourNumbersOf(values);
    if (within) for (let tile = 0; tile < numbers.length; tile++) if (!(values[tile] < within)) numbers[tile] = ALL_COLOURS.length;
    return numbers;
  };
  coloursNow = shown.coloursOf;
  drawHexagons(!quietly); renderSelection(); renderSummits(); renderResultTimes();
  if (!quietly && !isPainted && regionMap.state.isDone) { isPainted = true; renderStatus(); }
  closeCardOfPlace();
}
// Trial "summits": the minutes of the view, average or longest trip as chosen, at places that stand out. None while the map shows a comparison or
// for a time beyond the filter. "Best areas in detail" (trial "window") has them by itself, as soon as its colours are there.
const wantsSummits = () => trialChoice("summits") === "on" || wantsWindow(), showsSummits = () => fairnessShown() !== "fairness" && (trialChoice("summits") === "on" || showsWindow());
// The colour a tile with this time has on the map now: comparison, "Best areas in detail" and the filter included.
let coloursNow = colourNumbersOf;
const colourOnMap = (value, fairness) => SHOWN_COLOURS[coloursNow([value], [fairness])[0]];
const colourOfValue = (value) => (showsWindow() ? WINDOW_COLOURS[windowNumbersOf([value], bestTime(), 0)[0]] : SHOWN_COLOURS[colourNumbersOf([value])[0]]);
let summitsLoading = null, summitsShown = "";
// The files are fetched before anything asks for them: an addition that is missing must not stop the map. Another try after half a minute at the earliest.
function loadSummits() {
  if (summitsLoading) return;
  const { folder } = regionMap;
  summitsLoading = downloadJson(folder + "summits.json").then(async (found) => { await Promise.all([found.file, ...Object.values(found.sets).map((set) => set.file)].map((file) => fetchDataFile(folder + file))); regionMap.useSummits(found); })
    .catch(() => { setTimeout(() => { summitsLoading = null; }, 30000); });
}
// The visitor's own places carry the time of their exact tile too, once there are several: one of them can be a good place to meet.
const timesOwnPlaces = () => showsSummits() && trialChoice("dots") === "on" && state.places.length > 1 && state.places.length <= 12 && !isComparing();
let dotsShown = "";
function renderPlaceDots() {
  const isTimed = timesOwnPlaces(), within = filterInForce(), dots = trialChoice("dots") === "on" ? state.places.map((place) => { const value = isTimed ? regionMap.finalValueAt(place.tile) : null, hasTime = value !== null && value < settings.noConnectionMinutes && (!within || value < within); return { point: tiles.point(place.tile).map((part) => part / 1e7), name: String(place.name || ""), time: hasTime ? minutesText(value) : "", colour: hasTime ? colourOfValue(value) : "" }; }) : [];
  const now = JSON.stringify(dots); if (now === dotsShown) return; dotsShown = now; mapView.setPlaceDots(dots);
}
function renderSummits() {
  renderPlaceDots();
  const within = filterInForce(), isOn = showsSummits() && state.places.length && !isComparing();
  const rows = isOn ? regionMap.summitsInView(mapView.map.getZoom(), bestTime()).filter(({ value }) => value < settings.noConnectionMinutes && (!within || value < within)).map((row) => Object.assign(row, { text: minutesText(row.value), colour: colourOfValue(row.value) })) : [];
  const now = rows.length ? mapView.map.getZoom().toFixed(2) + rows.map((row) => row.latitude + row.text + row.colour).join() + state.places.map((place) => place.tile).join() : ""; if (now === summitsShown) return;
  summitsShown = now; mapView.showSummits(rows, showsWindow());
}
// Which groups of joined countries the places lie in, or null while one of them is not known.
let stationGroup = null;
function groupsOfCountedPlaces() {
  if (!stationGroup) stationGroup = groupOfStations(countries);
  const stationsOfPlaces = countedJobs.map((job) => regionMap.stationOfPlace(keyOf(job)));
  return stationsOfPlaces.length && stationsOfPlaces.every((station) => station >= 0) ? [...new Set(stationsOfPlaces.map(stationGroup))] : null;
}
// Whether nothing in the timetables joins the places that count: then no tile has a travel time to all of them. Known once their stations are.
const placesAreApart = () => { const groups = countries && regionMap && countedJobs.length > 1 ? groupsOfCountedPlaces() : null; return Boolean(groups) && groups.length > 1; };
const APART_TEXT = "Nothing connects these places yet, so no tile reaches all of them.";
let showTimer = 0;
const showValuesSoon = () => { if (!showTimer) showTimer = setTimeout(() => { showTimer = 0; showValues(); tellWhenApart(); }, 80); };
// The places that count, per calculation: key -> { weight, job }. Places on the same tile share a calculation; their weights add up.
function targetOfPlaces(view) {
  const target = new Map();
  for (const job of wantedJobs(view)) { const key = keyOf(job), entry = target.get(key); if (entry) entry.weight += job.weight; else target.set(key, { weight: job.weight, job }); }
  return target;
}
// The order in which a list is calculated: the place nearest the weighted middle of all its places first, the others
// as they stand in the list. That place alone gives the best first picture of the whole list.
function middleFirst(entries) {
  if (!settings.centralPlaceFirst || entries.length < 2) return entries;
  let weightSum = 0, latitude = 0, longitude = 0, nearest = 0, nearestDistance = Infinity;
  const points = entries.map(([, { job }]) => tiles.point(job.tile));
  entries.forEach(([, { weight }], number) => { weightSum += weight; latitude += weight * points[number][0]; longitude += weight * points[number][1]; });
  latitude /= weightSum; longitude /= weightSum;
  const narrowing = Math.cos(latitude / 1e7 * Math.PI / 180);                    // a degree of longitude is shorter than one of latitude
  points.forEach((point, number) => { const distance = Math.hypot(point[0] - latitude, (point[1] - longitude) * narrowing); if (distance < nearestDistance) { nearestDistance = distance; nearest = number; } });
  return [entries[nearest], ...entries.slice(0, nearest), ...entries.slice(nearest + 1)];
}
// Asks for what the places that count need now; the map keeps its picture until the new values are there.
// Trial "before": the line around what was within the filter time before the day, the direction or the ticket changed.
const BEFORE_TOO_SMALL = "Line of before: too small here. Zoom in and switch again.";
let viewShown = null, lineBeforeText = "";
function setLineBefore(lines, text) { if (!text && !lineBeforeText) return; lineBeforeText = text; mapView.setLineBefore(lines); renderLineBefore(); }
function renderLineBefore() { const line = element("legendBefore"); line.hidden = !lineBeforeText; line.innerHTML = '<span aria-hidden="true"></span> '; line.append(lineBeforeText); }
function keepLineBefore() {
  if (trialChoice("before") !== "on") { setLineBefore([], ""); viewShown = null; return; }
  const now = { kindOfDay: state.kindOfDay, direction: state.direction, ticketMode: state.ticketMode, rest: JSON.stringify([state.places.map((place) => [place.tile, place.isOn, place.weight]), state.dayparts, state.activeDaypart, acrossPlaces]) }, last = viewShown;
  viewShown = now;
  if (!last) return;
  if (last.rest !== now.rest) { setLineBefore([], ""); return; }
  const changed = [["kindOfDay", KINDS_OF_DAY], ["direction", DIRECTIONS], ["ticketMode", TICKET_MODES]].filter(([key]) => last[key] !== now[key]);
  if (!changed.length) return;
  const within = filterInForce(), picture = regionMap.drawn();
  if (!regionMap.state.isDone) { return; }       // an unfinished picture has no true border: an earlier line stays
  if (!within || !picture) { setLineBefore([], ""); return; }
  const { west, east } = mapView.box(0), width = mapView.map.getContainer().clientWidth * (picture.box.east - picture.box.west) / (east - west);
  const lines = borderOfPicture(mapView.hexagonCanvas, picture.box, width, [settings.filterRestColour, settings.notCalculatedYetColour]);
  setLineBefore(lines, lines.isTooSmall ? BEFORE_TOO_SMALL : !lines.length ? "" : "Line: " + changed.map(([key, options]) => options.find((option) => option.key === last[key]).label.replace(/^[←→] /, "")).join(", ") + ", within " + timeText(within));
}
function refreshValues() {
  if (!regionMap) return;
  keepLineBefore();
  regionMap.want(middleFirst([...targetOfPlaces()]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })));
  batchTotal = regionMap.searchesLeft(); showValues(); renderStatus(); renderSwitches();
}
// What was tapped is painted first, and the map is worked out after that frame. Several taps until then are worked out once.
let refreshWaits = false;
function refreshAfterThisFrame() {
  if (refreshWaits) return;
  refreshWaits = true; requestAnimationFrame(() => setTimeout(() => { refreshWaits = false; refreshValues(); }));
}
let refreshScheduled = false;
function refreshValuesSoon() { if (!refreshScheduled) { refreshScheduled = true; requestAnimationFrame(() => { refreshScheduled = false; refreshValues(); }); } }

// Paints the tiles of the visible part of the map and a margin around it. whileMoving: the map is still being dragged or
// zoomed; then a small change of zoom alone is no reason to paint again, as the picture is stretched with the map.
let lastPaintEnd = 0, lastPaintMilliseconds = 0;
function drawHexagons(evenIfUnmoved, whileMoving) {
  if (!regionMap) return;
  const start = performance.now();
  if (!regionMap.paint({ colours: SHOWN_COLOURS, waitingNumber: NOT_YET_NUMBER, oldFrom: NEW_COLOURS.length }, evenIfUnmoved, whileMoving)) return;
  drawn = regionMap.drawn(); lastPaintEnd = performance.now(); lastPaintMilliseconds = lastPaintEnd - start;
  if (!whileMoving) renderLegend();
}
// All times the filter slider could stop at (finer than the borders of the colour steps).
function filterStops() {
  const stops = []; let minutes = 0;
  for (const part of settings.filterFineSteps) while (minutes < part.upTo) { minutes += part.every; stops.push(minutes); }
  return stops;
}
// The filter can only be set to times that change something: from the first stop above the shortest value shown (so
// that at least those tiles pass) to the first stop above the longest (everything passes: no filter).
let choicesHeld = null;                                   // while one step of the slider is carried out: the times shown do not change in it
function filterChoices() {
  if (choicesHeld) return choicesHeld;
  const { smallest, largest } = hasValues() ? regionMap.range() : { smallest: 1, largest: 0 };
  if (smallest > largest) return [];
  const stops = filterStops(), stopAbove = (value) => { const number = stops.findIndex((stop) => stop > value); return number < 0 ? stops.length - 1 : number; };
  return stops.slice(stopAbove(smallest), stopAbove(largest) + 1);
}
// The filter time that applies now: the chosen one brought onto one of the choices; 0 when everything passes.
function filterInForce() {
  if (isComparing() || showsWindow()) return 0;                       // trial "compare": the scale of differences knows no filter
  const choices = filterChoices();
  if (!state.filterMinutes || choices.length < 2 || state.filterMinutes >= choices[choices.length - 1]) return 0;
  return choices.find((choice) => choice >= state.filterMinutes);
}
// The colours behind the numbers: the scale, "> 24 h", the grey beyond the filter, "not calculated yet", the steps of a comparison.
const NEW_COLOURS = [...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...COMPARE_COLOURS, ...WINDOW_COLOURS, ...FAIRNESS_COLOURS], FAIRNESS_NUMBER = NOT_YET_NUMBER + 1 + COMPARE_COLOURS.length + WINDOW_COLOURS.length;
// The same colours faded, for what is still that of the direction or day before.
const partsOfColour = (colour) => colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\d+/g).map(Number), greyParts = partsOfColour(settings.notCalculatedYetColour);
const fadedColour = (colour) => colour && "rgb(" + partsOfColour(colour).slice(0, 3).map((part, index) => Math.round(settings.oldColourShare * part + (1 - settings.oldColourShare) * greyParts[index])).join(",") + ")";
const SHOWN_COLOURS = [...NEW_COLOURS, ...NEW_COLOURS.map(fadedColour)];
const timeText = (minutes) => (minutes >= 60 && minutes % 60 === 0 ? minutes / 60 + " h" : minutesText(minutes));
// While the map moves, called once per frame before the map is drawn, so that new tiles stand in that same frame: with a pause twice as
// long as the last painting took, except when the view has left the painted picture.
function drawWhileMoving() { if (performance.now() - lastPaintEnd >= 2 * lastPaintMilliseconds || regionMap.isOverEdge()) drawHexagons(false, true); }

// ---------------------------------------------------------------------------------------------------------------------
// Legend, status, calculation list

// The page's own names of dayparts are written small within a line; a visitor's names stay as they are.
const nameInSentence = (name) => (DEFAULT_DAYPARTS.some((daypart) => daypart.name === name) ? name.toLowerCase() : name);
// The sentence and the scale that belong to "Short and fair" and "Fairness %".
function renderFairnessLegend() {
  const sentence = element("acrossSentence"), box = element("fairnessScale"), fair = fairnessShown(), isScale = fair === "fairness";
  document.body.classList.toggle("showsFairness", isScale); sentence.hidden = !fair; sentence.textContent = FAIRNESS_SENTENCES[fair] || ""; box.hidden = !isScale;
  if (!isScale || box.childElementCount) return;
  const fields = (colours) => "<div class=\"legendBar\">" + colours.map((colour) => "<span style=\"background:" + colour + "\"></span>").join("") + "</div>";
  box.innerHTML = "<div class=\"fairnessSteps\"><div class=\"compareWords\"><span>unequal</span><span>equally long</span></div>" + fields(FAIRNESS_COLOURS) + "<div class=\"legendEnds\" style=\"justify-content:space-evenly\">" + FAIRNESS_BORDERS.map((border) => "<span>" + border + "%</span>").join("") +
    "</div></div><div class=\"fairnessNone\"><div class=\"compareWords\"><span>" + settings.noConnectionLabel + "</span></div>" + fields([NO_CONNECTION_COLOUR]) + "</div>";
}
const OLD_COLOURS_TEXT = " Faded: as before the change.";
// While a list is being calculated, the heading says of how many places the map already shows the average.
// Two places on one tile share a search: the picture is whole when all searches are in, not when they are as many as the places.
const placesSoFar = () => { const wanted = wantedJobs().length, searches = new Set(wantedJobs().map(keyOf)).size, fewest = countedJobs.length ? regionMap.fewestInView() : 0; return fewest && fewest < searches ? "at least " + fewest + " of your " + wanted + " places so far" : ""; };
// The open list by its name, as long as it is unchanged: "ESN East (8 places)". What stands in brackets at the end of a name, and more than 26 letters, is left out here.
function openListText() {
  const current = state.places.length > 1 && !example && prestoredLists.length ? currentList() : null; if (!current) return "";
  const name = String((current.own ? state.ownLists : prestoredLists)[current.index].name), short = name.replace(/\s*\([^)]*\)$/, "") || name;
  return (short.length > 26 ? short.slice(0, 25).trimEnd() + "…" : short) + " (" + state.places.length + " places)";
}
function renderLegend() {
  renderFilter(); renderAlone(); renderFront();
  const title = element("legendTitle"), scale = element("legendScale"), note = element("legendNote");
  const daypartText = state.activeDaypart < 0 ? (hoursAreOwn() ? "your own hours" : nightIsApart() ? "except nights" : "all hours") : (hoursAreOwn() ? "your own " : "") + nameInSentence(state.dayparts[state.activeDaypart].name);
  renderCompareLegend(); renderWindowLegend(); renderFairnessLegend();
  // ON TRIAL (legendwords): one place by its name when that is short, several as what they are, an average.
  const isClearer = trialChoice("legendwords") === "clearer", count = state.places.length, way = state.direction === "to" ? "to" : "from", onlyName = count === 1 ? String(state.places[0].name) : "";
  // With several places the first word says that it is an average. The name of an open list stands there when it all fits on one line; the line over the panel has it too.
  const isSeveral = count > 1 && !placeAlone(), ending = ", " + kindLabel(state.kindOfDay) + ", " + daypartText + ticketText(state.ticketMode).replace(" · ", ", ");
  const start = longestShown() ? "Longest trip " + way + " " : isSeveral ? "Average " + way + " " : way === "to" ? "To " : "From ", listText = isSeveral && !placesSoFar() ? openListText() : "", withName = listText && nameThatFits(title, listText, start, ending);
  const placesText = isSeveral ? (placesSoFar() ? start + placesSoFar() : withName ? start + withName : start + (wantedJobs().length < count ? wantedJobs().length + " of " : "") + count + " places")
    : isClearer && onlyName && onlyName.length <= 20 ? start + onlyName : start + (placeAlone() ? shortNameOf(alone.name) + " alone" : "your places");
  // Before the first place the heading says what the map is about.
  title.textContent = !state.places.length ? "Travel times by public transport" : (isComparing() ? (longestShown() ? "Longest trip compared with " : "Compared with ") + here.name + " (" + minutesText(hereValue()) + ")" : placesText) + ending;
  if (showsWindow()) title.textContent = (longestShown() ? "Longest trip " : "Average ") + state.direction + " " + wantedJobs().length + " places, " + kindLabel(state.kindOfDay) + ", " + daypartText;
  if (state.places.length && fairnessShown()) title.textContent = (fairnessShown() === "fair" ? "Short and fair, " : "Fairness, ") + (title.textContent[0].toLowerCase() + title.textContent.slice(1)).replace(/^average /, "");
  // The scale is fixed, so it is drawn once: one bar per range with its shades, the end values underneath.
  // Trial "legendunits": the numbers under a range have the unit of the words above it: 40 and 50 stand under "30–60 min", not under "½–1 h"; "1½" as on a clock, not "1.5".
  const units = trialChoice("legendunits"), isOneUnit = units === "one"; if (scale.dataset.units !== units) { scale.textContent = ""; scale.dataset.units = units; }
  if (!scale.childElementCount) {
    for (const range of [...COLOUR_RANGES, { name: "beyond", label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }]) {
      const part = document.createElement("div"); part.className = "legendRange"; part.dataset.range = range.name;
      const bar = document.createElement("div"); bar.className = "legendBar";
      for (const colour of range.colours) { const field = document.createElement("span"); field.style.background = colour; bar.append(field); }
      const ends = document.createElement("div"); ends.className = "legendEnds";
      // Only the borders between the fields; the label above already names the ends.
      ends.style.justifyContent = "space-evenly"; ends.innerHTML = range.borders.map((border) => "<span>" + (border < 60 ? border : isOneUnit && border % 60 === 30 ? Math.floor(border / 60) + "½" : border / 60) + "</span>").join("");
      // Each number under a tick at the border it stands for, as on a syringe or a ruler. Of three the middle one has only its tick: "3 4 5" would run together to 345. The ranges get the room their numbers need.
      if (isOneUnit) {
        part.style.flex = ({ short: 46, easy: 54, medium: 30, far: 38, veryFar: 58, beyond: 34 })[range.name] + " 1 0px"; part.style.minWidth = "max-content"; ends.style.cssText = "position:relative;height:1.55em;margin-top:0";
        [...ends.children].forEach((number, index, all) => { if (all.length === 3 && index === 1) { number.title = number.textContent + " h"; number.textContent = "\u00a0"; } number.style.cssText = "position:absolute;top:0;transform:translateX(-50%);padding-top:3px;line-height:1.2;background:linear-gradient(currentColor,currentColor) center top/1px 4px no-repeat;left:" + 100 * (index + 1) / range.colours.length + "%"; });
      }
      const label = document.createElement("div"); label.className = "legendRangeLabel"; label.textContent = isOneUnit && range.upTo === 60 ? "30–60 min" : range.label;
      part.append(label, bar, ends); scale.append(part);
    }
  }
  const wanted = wantedJobs().length, apart = element("legendApart"), isApart = placesAreApart();
  // What the grey of tiles that nothing joins to the places means.
  const hasGrey = hasValues() && regionMap.hasApart(), isFarOut = isClearer && hasValues() && mapView.map.getZoom() < settings.countriesInViewZoom;
  apart.hidden = !isApart && !hasGrey && !isFarOut;
  if (!apart.hidden) apart.innerHTML = isApart ? "<b>" + APART_TEXT + "</b>" : (hasGrey ? "<span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> " : "") + (!isClearer ? "not connected yet." : (hasGrey ? "or without" : "Without") + " colour: no travel times here yet.");
  if (isApart) { note.textContent = ""; return; }
  if (!hasValues()) {
    note.textContent = !state.places.length ? "Choose a place to colour the map. " : !wanted ? (heldBack ? "Not calculated: see the note under Places." : "Every place has weight 0.") : !shares ? "No hour counts: give a daypart hours and a weight." : "Calculating…";
    if (!state.places.length) note.innerHTML = "Choose a place to colour the map. <span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> the tiles, without travel times yet.";
    if (note.textContent === "Calculating…") note.innerHTML = "Calculating… <span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> not calculated yet." + (regionMap && regionMap.hasOld() ? OLD_COLOURS_TEXT : "");
    return;
  }
  const parts = showsWindow() ? [] : [nightCounts() ? "Average travel time from door to door, with walking and waiting, nights included. A journey by day is often shorter." : "Average travel time from door to door, with walking and waiting."];
  if (wantsWindow() && !showsWindow() && regionMap.best() === null) parts.unshift("Looking for the shortest time…");
  if (longestShown() && !showsWindow()) parts.unshift("Each tile shows the time of whoever travels longest.");
  if (fairnessShown() === "fairness") parts[0] = "Fairness compares the average travel times of the places, from door to door.";
  if (filterInForce()) parts.unshift("<b>Within " + timeText(filterInForce()) + ".</b> <span class=\"swatch\" style=\"background:" + settings.filterRestColour + "\"></span> everything beyond.");
  note.innerHTML = parts.join(" ") + (regionMap.hasOld() ? OLD_COLOURS_TEXT : "");
}

// Whether the last tiles of the view are painted too: they are known a moment earlier, and the state line says "ready" only with the painting.
let isPainted = true;
// "To ", or with another measure than the average "Longest trip to ", "Short and fair, to ".
function measureWords() {
  const way = state.direction === "to" ? "to " : "from ", measure = longestShown() ? "Longest trip " : { fair: "Short and fair, ", fairness: "Fairness, " }[fairnessShown()] || "";
  return measure ? measure + way : way[0].toUpperCase() + way.slice(1);
}
// The page's usual picture, nothing chosen besides places, direction and day: the line then says what the map is about, for whoever opens a shared link sees a
// coloured map at once. An open list stands there by its name; what has no room goes, first the number of places, then the name (the legend has both).
const isPlainPicture = () => !longestShown() && !fairnessShown() && !placeAlone() && !nowPart() && state.activeDaypart < 0 && wantedJobs().length === state.places.length && state.ticketMode === TICKET_MODES[0].key && !filterInForce();
// Whether a text has room on one line of an element. Asked often with the same text, so the answer is kept.
let lineMeasure = null; const oneLineAnswers = new Map();
function fitsOnOneLine(box, text) {
  const key = box.id + innerWidth + text; if (oneLineAnswers.has(key)) return oneLineAnswers.get(key);
  if (!lineMeasure) lineMeasure = document.createElement("canvas").getContext("2d");
  const room = box.clientWidth - 2; lineMeasure.font = getComputedStyle(box).font; const answer = lineMeasure.measureText(text).width <= room;
  if (room > 0 && document.fonts.status === "loaded") { if (oneLineAnswers.size > 60) oneLineAnswers.clear(); oneLineAnswers.set(key, answer); }
  return answer;
}
// The name of the open list with the number of its places, or without it, or nothing: what has room on one line.
const nameThatFits = (box, name, start, end) => [name, name.replace(/ \(\d+ places\)$/, "")].find((text) => fitsOnOneLine(box, start + text + end));
function plainPictureText(line) {
  const start = "By public transport " + (state.direction === "to" ? "to " : "from "), end = ", " + kindLabel(state.kindOfDay), name = openListText(), number = state.places.length + (state.places.length === 1 ? " place" : " places");
  if (!name) return start + number + end;
  return start + (nameThatFits(line, name, start, end) || number) + end;
}
// That a tap gives the time of a spot is said nowhere else: until this visitor has seen one, by a tap or beside the mouse (a place found by the search and the own places do not count), the line under the map says it.
// On the card of the only place the card says it itself. Not with a time filter, nor for the example.
let hasSeenTime = false;
const saysTapForTime = () => !hasSeenTime && !state.selection && !example && !filterInForce() && hasValues();
function sawTimeOf(tile) { if (hasSeenTime || state.places.some((place) => place.tile === tile) || !hasValues() || valueAt(tile) === null) return; hasSeenTime = true; renderStatus(); }
function renderStatus() {
  const line = element("statusLine"), fill = element("progressFill"), bar = element("progressBar");
  let text = loadingText, fraction = loadingText ? loadingShare : null, busy = Boolean(loadingText), heard = "Calculating";
  if (!loadingText && regionMap) {
    const wanted = wantedJobs().length, { failure, searching, searchSeconds, isDone } = regionMap.state, open = regionMap.searchesLeft();
    if (!isDone) isPainted = false;
    const isReady = isDone && isPainted;
    if (failure) text = "Stopped";
    else if (heldBack) text = state.places.length + " places · not calculated (see the note under Places)";
    else if (!state.places.length) text = "Search or tap the map to choose a place";
    else if (open && isReady) { text = saysTapForTime() ? "Ready here · tap a spot for its time" : "Ready here · still calculating farther away"; busy = true; fraction = null; }      // the view is finished, the search goes on beyond it
    else if (open && !countedJobs.length && regionMap.bytesLoading() > 1e6) { heard = "Loading timetables"; text = heard + " · " + Math.round(regionMap.bytesLoading() / 1e6) + " MB so far"; busy = true; fraction = null; }
    else if (open) {
      // Two places on one tile share a calculation, so there can be fewer calculations than places.
      batchTotal = Math.max(batchTotal, open);
      const number = batchTotal - open + 1, secondsLeft = searchSeconds.length ? open * searchSeconds.reduce((sum, seconds) => sum + seconds, 0) / searchSeconds.length : 0;
      text = "Calculating " + number + " of " + batchTotal + (batchTotal > settings.placesNamedPerTile && secondsLeft ? " · " + (secondsLeft < 50 ? "under a minute" : "about " + Math.round(secondsLeft / 60) + " min") + " left" : "") + (searching ? ": " + arrow(searching.job.direction) + " " + nameOfJob(searching.job) : "");
      fraction = batchTotal > 1 ? (number - 0.5) / batchTotal : null; busy = true;
    } else if (regionMap.listProgress()) { const { fraction: done } = regionMap.listProgress(); text = "Calculating travel times by public transport"; fraction = done || null; busy = true;
    } else if (wanted && shares && !isReady) { text = countedJobs.length < wanted && wanted > 1 ? "Calculating travel times by public transport" : "Working out the tiles in view…"; busy = true; fraction = null; }
    else if (saysTapForTime()) text = ["By public transport · tap a spot for its time", "Public transport · tap for a time"].find((one, last) => last || fitsOnOneLine(line, one));
    else if (isPlainPicture()) text = plainPictureText(line);
    else text = measureWords() + (placeAlone() ? shortNameOf(alone.name) + " alone" : (wanted < state.places.length ? wanted + " of " : "") + state.places.length + (state.places.length === 1 ? " place" : " places") + (wanted < state.places.length ? " (the others have weight 0)" : "")) + ", " + (nowPart() ? "now, " : "") + kindLabel(state.kindOfDay) + (state.activeDaypart >= 0 && !nowPart() ? ", " + nameInSentence(state.dayparts[state.activeDaypart].name) : "") + ticketText(state.ticketMode).replace(" · ", ", ");
  }
  // On a phone the open panel covers the legend: this line then is all that says what the map shows, the time filter too.
  line.textContent = text + (!busy && regionMap && filterInForce() ? ", within " + timeText(filterInForce()) : "");
  bar.classList.toggle("busy", busy); bar.classList.toggle("unknown", busy && fraction === null);
  fill.style.width = fraction === null ? "" : Math.round(fraction * 100) + "%";
  document.body.dataset.busy = busy ? "yes" : "no";
  if (!loadingText) announceStatus(text, busy, heard);
}

// For screen readers: what has changed, once, not every step of a calculation.
let announced = "";
function announce(text) { if (text && text !== announced) element("announcer").textContent = announced = text; }
function announceStatus(text, busy, heard) { announce(busy ? heard : text); }

function renderCalculations() {
  const { failure, searching, finished, searchMegabytes } = regionMap.state, note = element("failureNote"), list = element("calculationList");
  note.hidden = !failure; note.textContent = failure ? plainFailure(failure) + " " : "";
  if (failure) note.append(tryAgainButton());
  element("calculationNow").textContent = searching && regionMap.searchesLeft() ? "Running: " + arrow(searching.job.direction) + " " + nameOfJob(searching.job) + ", " + kindLabel(searching.job.kindOfDay) + ticketText(searching.job.ticketMode) + " · " + regionMap.state.waitingSearches + " waiting"
    : finished.length ? "" : "Nothing calculated yet. One search of the timetable covers one place, one direction, one kind of day and one of \"all connections\" or \"D-Ticket only\". The tiles are worked out from it as they come into view.";
  list.textContent = "";
  for (const { job, seconds } of finished) {
    const row = document.createElement("div"); row.className = "calculationRow";
    const name = document.createElement("span"); name.textContent = arrow(job.direction) + " " + nameOfJob(job) + " · " + kindLabel(job.kindOfDay) + ticketText(job.ticketMode);
    const time = document.createElement("span"); time.className = "seconds"; time.textContent = seconds.toFixed(1) + " s";
    row.append(name, time); list.append(row);
  }
  element("engineNote").textContent = regionMap.isSearchReady() ? "The timetable search is ready" + (searchMegabytes ? ", " + Math.round(searchMegabytes) + " MB" : "") + ". It is released after a pause." : finished.length ? "The timetable has been released from memory; the results stay." : "";
}

// ---------------------------------------------------------------------------------------------------------------------
// Places

// Trial "level": until the first place of this visit the panel keeps back what does nothing yet: direction, day, hours, saving and clearing. Once shown, it stays.
let hadPlaces = false;
function renderLevel() {
  hadPlaces = hadPlaces || state.places.length > 0; document.body.classList.toggle("firstLevel", (trialChoice("level") === "first" || isTidy()) && !hadPlaces);
  if (document.body.classList.contains("tidy") !== isTidy()) { document.body.classList.toggle("tidy", isTidy()); element("aboutFold").open = !isTidy(); }
}
// Trial "tidy": each thing where it is decided. The card of an added place closes once its map is there, the card says only what concerns this trip,
// "About" and the sources are behind one line, the panel starts with what already works, weights are asked for from the second place on.
const isTidy = () => trialChoice("tidy") === "on";
let closesWithTheMap = null;      // the place added last, until its map is there
function closeCardOfPlace() {
  if (!closesWithTheMap || !hasValues() || !regionMap.state.isDone || countedJobs.length < wantedJobs().length) return;
  const isStill = isTidy() && state.places.includes(closesWithTheMap) && state.selection && state.selection.tile === closesWithTheMap.tile; closesWithTheMap = null;
  if (isStill && !spot) { state.selection = null; renderSelection(); }
}
// Whose timetables the map in view rests on.
function sourcesInView() {
  if (!mapView || !countryIndex) return null;
  const bounds = mapView.map.getBounds(), points = state.places.map((place) => { const [latitude, longitude] = tiles.point(place.tile); return [longitude / 1e7, latitude / 1e7]; }), keys = countries ? countries.keys : [];
  return sourcesSeen([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()], points, [HOME_KEY, ...keys], countryIndex.countries, countryIndex.sets.filter((set) => setsOf(set.country).includes(set)));
}
function renderSources() { const sources = sourcesInView(); if (sources && sources.length) writeSources(element("legendSources"), sources, element("creditsButton")); }
const sourcesText = () => { const sources = sourcesInView(), notice = document.querySelector("a[href*=\"legal-notice\"]"); return (sources && sources.length ? sourcesInWords(sources) + " " : "") + "All sources: " + notice.href.replace(/^https?:\/\//, ""); };
function showSources() {
  if (!isTidy()) { mapView.openCredits(); return; }
  element("panel").classList.remove("collapsed"); element("panelHeader").setAttribute("aria-expanded", "true"); element("aboutFold").open = true;
  element("creditsText").scrollIntoView({ block: "start" }); element("creditsText").focus({ preventScroll: true });
}
function renderPlaces() {
  renderLevel();
  renderTicketSwitch();
  const list = element("placesList"); list.textContent = "";
  state.places.forEach((place, index) => {
    const row = document.createElement("div"); row.className = "placeRow";
    const badge = document.createElement("span"); badge.className = "placeBadge"; badge.textContent = String(index + 1);
    const name = document.createElement("input"); name.type = "text"; name.value = place.name; name.title = "Name"; name.setAttribute("aria-label", "Name of place " + (index + 1));
    name.oninput = () => { place.name = name.value.slice(0, 80) || "Place"; delete place.near; persist();      // a name of the visitor's own is passed on as it is
      renderMarkers(); renderLists(); };
    name.onchange = () => { renderSelection(); };
    const weight = document.createElement("input"); weight.type = "number"; weight.min = "0"; weight.step = "0.5"; weight.value = String(place.weight); weight.title = "Weight"; weight.setAttribute("aria-label", "Weight of place " + (index + 1));
    weight.oninput = () => { place.weight = Math.max(0, Number(weight.value) || 0); persist(); refreshValuesSoon(); renderLists(); };
    const show = document.createElement("button"); show.type = "button"; show.textContent = "⌖"; show.title = "Show on the map"; show.setAttribute("aria-label", "Show place " + (index + 1) + " on the map");
    show.onclick = () => showTile(place.tile);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "✕"; remove.title = "Remove"; remove.setAttribute("aria-label", "Remove place " + (index + 1));
    remove.onclick = () => removePlace(index);
    row.append(badge, name, ...(isTidy() && state.places.length === 1 && place.weight > 0 ? [] : [weight]), show, remove); list.append(row);      // with one place there is no ratio
    if (trialChoice("limits") === "on") list.append(limitRow(place, index + 1, timeText, (limit) => { if (limit) place.limit = limit; else delete place.limit; persist(); renderLimitsHint(); renderSelection(); }));
  });
  renderLimitsHint();
  const placeCount = wantedJobs().length;
  const manyNote = regionMap && placeCount > 1 && !isSeveralOn(placeCount) ? " With this many places a tile does not name the single ones." + (placeCount >= settings.placesThatTakeAWhile ? " The first calculation takes a while; keep the page open." : "") : "";
  element("placesHint").textContent = placesAreApart() ? APART_TEXT : state.places.length ? "Places stay in this browser only." + manyNote
    : "Search above or tap the map to pick a tile, then add it as a place, or load a list. The map then shows for every tile the travel time to your places, or from them.";
  element("weightsHint").hidden = state.places.length < (isTidy() ? 2 : 1);
  const held = element("heldBackNote"); held.hidden = !heldBack;
  renderAwayNote();
}

// Trial "limits" (limits.js): what the time of the map includes, said as soon as a place has a limit; and the line of the card.
function renderLimitsHint() {
  let hint = element("limitsHint"); const isShown = trialChoice("limits") === "on" && state.places.some((place) => limitOf(place)); if (!hint && !isShown) return;
  if (!hint) { hint = document.createElement("div"); hint.id = "limitsHint"; hint.className = "note"; hint.textContent = LIMITS_HINT; element("placesList").after(hint); }
  hint.hidden = !isShown;
}
function limitsLineOf(tile) {
  const jobs = wantedJobs(), limited = trialChoice("limits") === "on" ? state.places.filter((place) => limitOf(place) && jobs.some((job) => job.tile === place.tile)) : [];
  if (!limited.length || !shares || isComparing() || isTheOnlyPlace(tile) || regionMap.isApartAt(tile) || valueAt(tile) === null || jobsAt(tile).length < jobs.length) return "";
  const minutesOf = (job) => { if (placeTimesReady()) return regionMap.timeAt(keyOf(job), tile, partsThatCount()); const hours = regionMap.hoursAt(keyOf(job), tile), minutes = hours ? minutesOfTile(hours, 0, shares) : undefined; return minutes >= settings.noConnectionMinutes ? NaN : minutes; };
  const trips = limited.map((place) => ({ name: place.name, limit: limitOf(place), minutes: minutesOf(jobs.find((job) => job.tile === place.tile)) }));
  return trips.some(({ minutes }) => minutes === undefined) ? "" : "<span class=\"limitsLine\">" + limitsLine(trips, timeText, (name) => "<span translate=\"no\">" + escapeText(name) + "</span>") + "</span>";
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
async function renderStoredNote() {
  const usage = await regionMap.usageOfKept().catch(() => null);
  element("storedText").textContent = !usage ? "This browser keeps no results between visits (its storage is switched off or not available)."
    : usage.count ? "Kept in this browser for your next visit: " + [[usage.count - usage.lists, "place"], [usage.lists, "long list"]].filter(([number]) => number).map(([number, what]) => number + " " + what + (number === 1 ? "" : "s")).join(" and ") + ", " + Math.max(1, Math.round(usage.bytes / 1e6)) + " MB. They never leave this device." : "Finished searches are kept in this browser for your next visit; none is kept yet.";
  element("storedDelete").hidden = !(usage && usage.count);
}
// ---------------------------------------------------------------------------------------------------------------------
// Direct links to the ready-made lists. The list and the view travel in the part of the address after "#", which the
// browser never sends to a server: #list=esn-east&direction=to&day=saturday&ticket=deutschlandticket&daypart=morning.
// "trip=longest" (also "fair" and "fairness") and "within=" (minutes, the slider "Show tiles") as well. Only "list" is needed; a part left out means the page's standard (from the places, weekday, all connections, whole day).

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
// Whether everybody gets the times shown now from a link: hours or weights the visitor has changed stay in this browser.
const hoursAreUsual = () => (state.activeDaypart >= 0 ? Boolean(standardDaypartName(state.dayparts[state.activeDaypart])) : sameDayparts(state.dayparts.filter((daypart) => !daypart.isNow), DEFAULT_DAYPARTS));
// The address part for what is shown now: "#list=…" while a ready-made list is loaded unchanged, else "".
function linkFragment() {
  const current = tiles && prestoredLists.length ? currentList() : null;
  if (!current || current.own) return "";
  const parts = ["list=" + linkNameOf(prestoredLists[current.index])];
  if (state.direction !== DIRECTIONS[0].key) parts.push("direction=" + state.direction);
  const kindOfDay = setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode = setAside.ticketMode || state.ticketMode;
  if (kindOfDay !== KINDS_OF_DAY[0].key) parts.push("day=" + kindOfDay);
  if (ticketMode !== TICKET_MODES[0].key) parts.push("ticket=" + ticketMode);
  const daypart = standardDaypartName(state.dayparts[(beforeNow || state).activeDaypart]);
  if (daypart) parts.push("daypart=" + daypart);
  // Only a measure that is shown here: with more places than the page takes apart, it shows the average whatever was chosen before.
  if ((!regionMap || isSeveralOn(wantedJobs().length)) && (acrossPlaces === "longest" || (acrossPlaces !== "average" && trialChoice("fairness") === "on"))) parts.push("trip=" + acrossPlaces);
  const within = playing ? playing.before : state.filterMinutes; if (within) parts.push("within=" + within);
  return "#" + parts.join("&");
}
const countryNames = (keys) => { const names = keys.map((key) => (countryIndex && countryIndex.countries[key] ? countryIndex.countries[key].name : key[0].toUpperCase() + key.slice(1).replace(/-/g, " "))); return names.length > 1 ? names.slice(0, -1).join(", ") + (names.some((name) => name.includes(" and ")) ? ", and " : " and ") + names[names.length - 1] : names.join(""); };
// The country of a point or tile. The outlines of the countries around it have to be loaded (loadOutlinesAt); without them it is "".
const HOME_KEY = "germany";
const keyOfTile = (tile) => { if (!countryIndex) return ""; if (tiles.isHome(tile)) return HOME_KEY; const [latitude, longitude] = tiles.point(tile); return countryAt(countryIndex, latitude / 1e7, longitude / 1e7) || ""; };
const outlinesOfPlaces = () => loadOutlinesAt(countryIndex, state.places.map((place) => tiles.point(place.tile)).map(([latitude, longitude]) => [latitude / 1e7, longitude / 1e7]));
// "the Netherlands" stands under N.
const byName = (one, other) => { const [first, second] = [one, other].map((key) => countryIndex.countries[key].name.replace(/^the /, "")); return first.localeCompare(second, "en"); };
// Whose hours the page shows: every one is Central European Time. Said where the hours are chosen, as soon as a country with
// another clock is on. hoursAhead: how far the clock of a country is ahead of that time on the days used.
const hoursAhead = (key) => { const hourIn = (timeZone) => Number(new Intl.DateTimeFormat("en", { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date("2027-01-07T12:00:00Z"))); try { return hourIn(countryIndex.countries[key].time_zone) - hourIn("Europe/Berlin"); } catch (error) { return 0; } };
function renderClockNote() {
  const keys = countries ? countries.keys.slice().sort(byName) : [], note = element("clockNote");
  const groups = [1, -1].map((ahead) => { const names = keys.filter((key) => hoursAhead(key) === ahead); return names.length ? "in " + countryNames(names) + " clocks are an hour " + (ahead > 0 ? "ahead" : "behind") : ""; }).filter(Boolean);
  note.hidden = !groups.length;
  note.textContent = groups.length ? "All hours are Central European Time; " + groups.join(", ") + "." : "";
}
function renderCountries() { element("countriesSection").hidden = !countryIndex; renderClockNote(); renderCoverage(); renderAwayNote(); }
const nameWithCapital = (key) => (key === HOME_KEY ? "Germany" : countryNames([key]).replace(/^the /, "The "));
function renderCoverage() {
  const box = element("coverage"), all = countryIndex ? [HOME_KEY, ...Object.keys(countryIndex.countries).filter((key) => !closed.has(key))].sort((one, other) => nameWithCapital(one).replace(/^The /, "").localeCompare(nameWithCapital(other).replace(/^The /, ""), "en")) : [];
  element("countriesNote").textContent = closedText(); box.hidden = !all.length;
  if (!all.length) return;
  const wasOpen = Boolean(box.querySelector("details[open]")), withGaps = all.filter((key) => KNOWN_GAPS[key]), whole = all.filter((key) => !KNOWN_GAPS[key]), apart = all.filter((key) => key !== HOME_KEY && countriesApart(countryIndex).includes(key));
  const list = (keys) => keys.map(nameWithCapital).map(escapeText).join(", ");
  box.innerHTML = "<details" + (wasOpen ? " open" : "") + "><summary>" + all.length + " countries on the map</summary>" +
    "<p><b>No known gaps:</b> " + list(whole) + ".</p><p><b>With gaps</b>, so real journeys can be shorter:</p><ul>" + withGaps.map((key) => "<li><b>" + escapeText(nameWithCapital(key)) + ":</b> " + escapeText(KNOWN_GAPS[key]) + "</li>").join("") + "</ul>" +
    (apart.length ? "<p><b>No journeys across the border yet:</b> " + list(apart) + ".</p>" : "") + "<p>Other countries are not on the map yet.</p></details>";
}
// Whether "D-Ticket only" leaves everything abroad as it is (countries.json: ticket_abroad "all"). Files without that mark count only the
// stretches abroad where the ticket itself is good. The notes on where that is go when it no longer matters.
const isTicketFreeAbroad = () => Boolean(countryIndex && countryIndex.ticket_abroad === "all");
const notesThatCount = (notes) => (isTicketFreeAbroad() ? notes.filter((note) => !/D.Ticket|Deutschlandticket/.test(note)) : notes);
// "D-Ticket only" shows when a place lies where it makes sense, and stays while it is switched on.
function renderTicketSwitch() {
  // Chosen on an earlier visit or in a link, but not offered here: said, with the way to the page that has it. Places and lists are the same there.
  const isMissed = Boolean(TICKET_PAGE) && setAside.ticketMode === "deutschlandticket"; element("ticketNote").hidden = !isMissed;
  if (isMissed) { element("ticketLink").href = TICKET_PAGE + linkFragment(); element("ticketNoteClose").onclick = () => { delete setAside.ticketMode; switchesChanged(); }; }
  element("ticketSwitch").hidden = TICKET_MODES.length < 2 || state.ticketMode === TICKET_MODES[0].key && !(tiles && state.places.some((place) => place.weight > 0 && (isTicketFreeAbroad() || TICKET_COUNTRIES.includes(keyOfTile(place.tile)))));
}
// Trial "gaps where they are": a visitor's own place without a stop near, in a country whose regional buses are missing everywhere (regional_buses_missing in
// countries.json, beside the country's notes). It lengthens every time on the map, so this goes before the gaps of the tapped tile.
const NO_STOP_NEAR_SECONDS = 1800;
function ownGapLineOf() {
  if (trialChoice("gaps") !== "near" || !countryIndex) return "";
  const isWithout = (job) => { const country = countryIndex.countries[keyOfTile(job.tile)]; return Boolean(country && country.regional_buses_missing) && regionMap.nearestWalkOf(keyOf(job)) >= NO_STOP_NEAR_SECONDS; };
  const names = [...new Set(countedJobs.filter(isWithout).map(nameOfJob))].map((name) => "<span translate=\"no\">" + escapeText(name) + "</span>"), last = names.length > 3 ? names.length - 2 + " more" : names.at(-1);
  if (!names.length) return "";
  const around = state.places.length === 1 ? "your place" : names.length === 1 ? names[0] : names.slice(0, names.length > 3 ? 2 : -1).join(", ") + " and " + last;
  return "Regional buses around " + around + " are missing on this map. Real trips can be much quicker.";
}
// Trial "gaps where they are": the town of this tile, and those of the places that count.
function townGapLineOf(tile) {
  const ofOwn = ownGapLineOf(); if (ofOwn) return ofOwn;
  const townOf = (one, list) => { const [north, east] = tiles.point(one); return townWithoutBuses(keyOfTile(one), north / 1e7, east / 1e7, list); };
  const ends = [tile, ...countedJobs.map((job) => job.tile)], townsOf = (list) => ends.map((one) => townOf(one, list)).filter(Boolean), names = (towns) => [...new Set(towns.map(({ name }) => name))];
  const missing = townsOf(TOWNS_WITHOUT_BUSES), sure = names(missing), perhaps = names(townsOf(TOWNS_PERHAPS_WITHOUT_BUSES)).filter((name) => !sure.includes(name)), said = (list) => list.map(escapeText).join(" and ");
  const here = townOf(tile, TOWNS_WITHOUT_BUSES), isOnlyHere = sure.length === 1 && here && here.name === sure[0], parts = [];
  if (sure.length) parts.push("<b>" + (isOnlyHere ? "Town buses are missing here:" : "The town buses of " + said(sure) + " are missing on this map:") + "</b> real trips are 0 to " + (missing.some(({ far }) => far) ? "15" : "5") + " minutes quicker.");
  if (perhaps.length) parts.push("Some bus lines around " + said(perhaps) + " may be missing on this map. Real trips can be quicker.");
  return parts.join(" ");
}
const gapLineOf = (tile) => { if (ownGapLineOf()) return ownGapLineOf(); const key = keyOfTile(tile); const isNear = trialChoice("gaps") === "near" || isTidy(), own = isNear ? townGapLineOf(tile) : ""; if (isNear && TOWNS_WITHOUT_BUSES[key]) return own; return (own && KNOWN_GAPS[key] ? own + "<br>" : own) + (KNOWN_GAPS[key] ? "<span class=\"quietText\">" + escapeText(nameWithCapital(key) + ": " + KNOWN_GAPS[key]) + "</span>" : ""); };
// Places that wait because they lie outside the countries of this map.
function renderAwayNote() {
  const count = state.awayPlaces.length; element("awayNote").hidden = !count;
  if (count) element("awayText").textContent = (count === 1 ? "1 place of this list lies outside the countries on this map. It does" : count + " places of this list lie outside the countries on this map. They do") + " not count now.";
}
// A country may be shown until a certain day only (countries.json: shown_until). Its files belong to those of all others, so they stay; but
// from the next day on its tiles are covered, no point in it can be chosen, and its places wait like those outside the map.
const closed = new Set();
async function closeExpired() {
  const gone = countryIndex && tiles ? expiredCountries(countryIndex).filter((key) => !closed.has(key)) : [];
  if (!gone.length) return;
  await loadOutlinesAt(countryIndex, gone.map((key) => { const [west, south, east, north] = countryIndex.countries[key].bounds; return [(south + north) / 2, (west + east) / 2]; }));
  const ready = gone.filter((key) => countryIndex.countries[key].rings && !closed.has(key));       // one without its outline: at the next look
  if (!ready.length) return;
  if (!closed.size) { const { at } = tiles; tiles.at = (latitude, longitude) => (closed.has(countryAt(countryIndex, latitude, longitude)) ? -1 : at(latitude, longitude)); }
  for (const key of ready) closed.add(key);
  mapView.cover([...closed].flatMap((key) => countryIndex.countries[key].rings));
  const isClosed = (tile) => tile >= 0 && closed.has(keyOfTile(tile)), leaving = state.places.filter((place) => isClosed(place.tile));
  state.ownLists = state.ownLists.map((list) => (!list.isAway && list.places.some((place) => isClosed(tiles.ofIdText(place.identifierText))) ? { name: list.name, places: list.places.map(keptPlace), isAway: true } : list));
  if (state.selection && isClosed(state.selection.tile)) state.selection = null;
  if (leaving.length) { state.awayPlaces.push(...leaving.map(keptPlace)); state.places = state.places.filter((place) => !leaving.includes(place)); placesChanged(); }
  loadPrestoredLists().catch(() => { /* the page works without them */ });
  renderCountries(); renderSelection();
}
const closedText = () => [...closed].map((key) => nameWithCapital(key) + " is not shown any more: its timetable could be used until " + dateText(Number(countryIndex.countries[key].shown_until.replaceAll("-", ""))) + ".").join(" ");
// Where the search looks: Germany and every country the site shows.
function searchArea() {
  const offered = countryIndex ? Object.entries(countryIndex.countries).filter(([key]) => !closed.has(key)).map(([, country]) => country) : [], box = settings.searchBoundingBox.split(",").map(Number);
  for (const { bounds } of offered) { box[0] = Math.min(box[0], bounds[0]); box[1] = Math.min(box[1], bounds[1]); box[2] = Math.max(box[2], bounds[2]); box[3] = Math.max(box[3], bounds[3]); }
  return { countryCodes: ["DE", ...offered.map((country) => country.search_code.toUpperCase())], box: box.join(",") };
}
// Whether a point is on the map. Where the tiles around it are not known yet it counts as such (tiles.bring loads them).
const isOnMap = (latitude, longitude) => !tiles.isKnownAt(latitude, longitude) || tiles.at(latitude, longitude) >= 0;
const showTile = (tile) => { const [latitude, longitude] = tiles.point(tile); mapView.showPoint(latitude / 1e7, longitude / 1e7); };
// Trials: things the owner wants to compare before deciding. Each is one entry of TRIALS in settings.js. Their switches
// show when the address carries "trials" (#trials=1, or #list=esn-east&trials=1). What is chosen stands in the address
// (&<key>=<option>) and stays in this browser until "Reset trials". A link switches off the trials of earlier links, not those chosen by hand in the list.
// Every choice takes effect at once, also by a link in an open tab; an entry with restarts: true loads the page again.
// Parts that name no trial or option of today change nothing, and "Copy link" never carries any of it.
// trialChoice(key) is what the code that a trial changes asks.
const trial = { on: false, choices: {}, byHand: new Set(), linked: [] }, TRIALS_KEPT = "germany-travel-times-v1-trials";
const isTrialOption = (entry, key) => entry.options.some((option) => option.key === key);
function readTrials() {
  const parts = new URLSearchParams(location.hash.slice(1));
  let kept = { ...trial.choices, byHand: [...trial.byHand] };
  try { kept = Object.assign({}, kept, JSON.parse(localStorage.getItem(TRIALS_KEPT) || "{}")); } catch (error) { /* no storage: what this page knows */ }
  trial.byHand = new Set(Array.isArray(kept.byHand) ? kept.byHand : trial.byHand);
  const named = parts.has("trials") ? TRIALS.filter((entry) => isTrialOption(entry, parts.get(entry.key))) : [];
  trial.choices = {}; trial.linked = [...parts.keys()].filter((key) => named.some((entry) => entry.key === key && parts.get(key) !== entry.default));
  // A link switches off what earlier links had switched on; what was chosen in the list of trials stays.
  for (const entry of TRIALS) trial.choices[entry.key] = named.includes(entry) ? parts.get(entry.key) : isTrialOption(entry, kept[entry.key]) && (!named.length || trial.byHand.has(entry.key)) ? kept[entry.key] : entry.default;
  trial.on = parts.has("trials") || trialsChosen().length > 0;
  keepTrials(); showNight();
}
const trialsChosen = () => TRIALS.filter((entry) => trial.choices[entry.key] !== entry.default);
function keepTrials() {
  const chosen = Object.fromEntries(trialsChosen().map((entry) => [entry.key, trial.choices[entry.key]]));
  try { if (Object.keys(chosen).length) localStorage.setItem(TRIALS_KEPT, JSON.stringify({ ...chosen, byHand: [...trial.byHand] })); else localStorage.removeItem(TRIALS_KEPT); } catch (error) { /* no storage */ }
}
const trialChoice = (key) => trial.choices[key];
// Trial "night": dark panels and a dimmed map, always or while the device is set to dark.
const deviceIsDark = matchMedia("(prefers-color-scheme: dark)");
const showNight = () => document.documentElement.classList.toggle("night", trialChoice("night") === "on" || (trialChoice("night") === "auto" && deviceIsDark.matches));
deviceIsDark.addEventListener("change", showNight);
// The page may have written its own address over a pasted one before it hears of it (followAddress, while it still starts). What was pasted counts; this listener is the first.
addEventListener("hashchange", (event) => { const wanted = event.newURL ? new URL(event.newURL).hash : location.hash; if (wanted !== location.hash) history.replaceState(null, "", location.pathname + location.search + wanted); });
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
  renderTrials(); showNight();
  if (!changed.length) return;
  if (changed.some((entry) => entry.key === "limits")) renderPlaces();
  renderLevel(); renderMarkers(); refreshValues(); renderSwitches(); renderLegend(); renderSelection();
}
function chooseTrials(choices) { for (const key of Object.keys(choices)) if (choices[key] === TRIALS.find((entry) => entry.key === key).default) trial.byHand.delete(key); else trial.byHand.add(key); const before = trial.choices; trial.choices = Object.assign({}, before, choices); trialsChanged(before); }
// The strip that says what a trial is and shows it (trialguide.js). Opened by a link with trials, or by "Show me" in their list.
let strip = null;                                        // { keys, at: which of them, isBusy }
let guideRun = null;
const isWide = () => !narrowScreen.matches;
function renderStrip() {
  if (!element("trialStrip")) return;
  const entry = strip && TRIALS.find((one) => one.key === strip.keys[strip.at]);
  drawStrip(element("trialStrip"), entry ? { entry, number: strip.at + 1, count: strip.keys.length, lacking: lackingFor(entry.key, state.places.length, !isWide()), isExample: Boolean(guided), isBusy: strip.isBusy } : null,
    { show: () => showGuide(entry.key), back: () => { endGuide(); renderStrip(); }, close: () => { endGuide(); strip = null; renderStrip(); try { sessionStorage.setItem(STRIP_CLOSED, location.hash); } catch (error) { /* no storage: it comes back */ } }, next: () => { const isShown = Boolean(guided); strip.at = (strip.at + 1) % strip.keys.length; if (isShown) showGuide(strip.keys[strip.at]); else renderStrip(); } });
}
// Closed in this tab, it does not come back when the page is only loaded again.
const STRIP_CLOSED = TRIALS_KEPT + "-closed", stripWasClosed = () => { try { return performance.getEntriesByType("navigation")[0].type === "reload" && sessionStorage.getItem(STRIP_CLOSED) === location.hash; } catch (error) { return false; } };
function tellTrials() { if (guided) endGuide(); strip = trial.linked.length ? { keys: trial.linked, at: 0, isBusy: false } : null; renderStrip(); }
function pointAt(selector) {
  for (const one of document.querySelectorAll(".pointedAt")) one.classList.remove("pointedAt");
  const target = selector && document.querySelector(selector); if (!target) return;
  if (element("panelBody").contains(target)) { if (element("panel").classList.contains("collapsed")) element("panelHeader").click(); target.scrollIntoView({ block: "center" }); }
  target.classList.add("pointedAt");
}
function endGuide() {
  guideRun = null; pointAt(""); if (strip) strip.isBusy = false; if (!guided) return;
  const { own, view } = guided; guided = null;
  endNow(); alone = null; Object.assign(state, { places: [], awayPlaces: [], filterMinutes: 0, activeDaypart: -1, selection: null }); acrossPlaces = "average"; takeOwn(own, true);
  if (isWide() === false && !element("panel").classList.contains("collapsed")) element("panelHeader").click();
  renderDayparts(); renderSwitches(); placesChanged(); renderSelection(); mapView.map.jumpTo(view);
}
// Example places instead of the visitor's own, the trial switched on, and what is new outlined.
async function showGuide(key) {
  const guide = GUIDES[key], entry = TRIALS.find((one) => one.key === key), run = (guideRun = {}), isOver = () => guideRun !== run, pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  if (!guide || !searchIsReady) return;
  if (!strip || !strip.keys.includes(key)) strip = { keys: [key], at: 0, isBusy: false };
  strip.isBusy = true; renderStrip(); showFinderNote("");
  if (trialChoice(key) === entry.default) chooseTrials({ [key]: entry.options.find((option) => option.key !== entry.default).key });
  const examples = placesOfGuide(guide), choose = ({ daypart, across, ...set } = {}) => { Object.assign(state, set); if (daypart) state.activeDaypart = state.dayparts.findIndex(({ name }) => name === daypart); if (across) acrossPlaces = across; };
  const finished = async () => { for (let turn = 0; turn < 300 && !isOver(); turn++) { await pause(200); if (!state.places.length || (countedJobs.length === state.places.length && regionMap.state.isDone && !refreshWaits)) return; } };
  try {
    await tiles.bring(examples.map(({ latitude, longitude }) => [latitude, longitude])); if (isOver()) return;
    if (!guided) { const { map } = mapView; endNow(); guided = { own: ownNow(), view: { center: map.getCenter(), zoom: map.getZoom() } }; }
    endNow(); pointAt(""); alone = null; state.selection = null; acrossPlaces = "average";
    Object.assign(state, { awayPlaces: [], places: [], direction: "from", kindOfDay: KINDS_OF_DAY[0].key, ticketMode: TICKET_MODES[0].key, filterMinutes: 0, dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1 });
    if (!element("panel").classList.contains("collapsed") && !isWide()) element("panelHeader").click();
    if (guide.isAdded) { showAllCountries(); placesChanged(); const [one] = examples; if (await selectPoint(one.latitude, one.longitude, one.name, true) && !isOver()) { await pause(900); addSelectionAsPlace(); } }
    else state.places = examples.map(({ name, latitude, longitude }, number) => { const tile = tiles.at(latitude, longitude); return { identifierText: tiles.idText(tile), tile, name, weight: 1, ...(guide.limits ? { limit: guide.limits[number] } : {}) }; });
    choose(guide.set); renderDayparts(); renderSwitches(); placesChanged(); renderSelection(); renderStrip();
    if (guide.centre) mapView.map.jumpTo({ center: guide.centre, zoom: guide.zoom }); else if (!examples.length) showAllCountries(); else if (!guide.isAdded) showPlaces(40, 0);
    await finished(); if (isOver()) return;
    if (guide.then) { choose(guide.then); renderDayparts(); switchesChanged(); await finished(); if (isOver()) return; }
    for (const [longitude, latitude] of guide.tap || []) { await selectPoint(latitude, longitude, null, false); await finished(); await pause(1500); if (isOver()) return; }
    await pause(400); if (!isOver() && guide.press && document.querySelector(guide.press)) { document.querySelector(guide.press).click(); await pause(1500); } if (!isOver()) pointAt(guide.point);
  } catch (error) { console.error(error); if (!isOver()) showFinderNote("The example could not be loaded. Try again."); } finally { if (!isOver() && strip) { strip.isBusy = false; renderStrip(); } }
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
    const show = document.createElement("button"); show.type = "button"; show.className = "quiet trialShow"; show.textContent = "Show me"; show.setAttribute("aria-label", "Show me: " + entry.label); show.onclick = () => showGuide(entry.key);
    look.append(" ", show); switches.append(label, row, look);
  }
  element("trialReset").onclick = () => { endGuide(); strip = null; renderStrip(); chooseTrials(Object.fromEntries(TRIALS.map((entry) => [entry.key, entry.default]))); };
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
// Opens the list an address names, with the view it names. An unknown name leaves everything as it is and says so.
function openLinkedList(linked) {
  const list = listOfLinkName(String(linked.get("list")).toLowerCase());
  if (!list) { showFinderNote("This link names a list this page does not have (“" + String(linked.get("list")).slice(0, 40) + "”). Choose one under “Load a list…”.", true); return false; }
  const isLoaded = listSignatureOf(list.places) === listSignatureOf(state.places);
  if (!isLoaded && state.places.length && !currentList() && !confirm("This link opens “" + list.name + "” (" + list.places.length + " places). Replace your " + state.places.length + " current place" + (state.places.length === 1 ? "" : "s") + "? They are not saved as a list.")) {
    showFinderNote("The link was not opened; your places are as they were."); return false;
  }
  const chosen = (options, value) => (options.some((option) => option.key === value) ? value : options[0].key);
  endNow(); state.direction = chosen(DIRECTIONS, linked.get("direction")); takeChoice("kindOfDay", KINDS_OF_DAY, linked.get("day"), KINDS_OF_DAY[0].key); takeChoice("ticketMode", TICKET_MODES, linked.get("ticket"), TICKET_MODES[0].key);
  const daypartName = String(linked.get("daypart") || "").toLowerCase();
  state.activeDaypart = daypartName ? state.dayparts.findIndex((daypart) => standardDaypartName(daypart) === daypartName) : -1;
  if (!isOwnAddress() && (daypartName && state.activeDaypart < 0 || !hoursAreUsual())) showFinderNote("You have changed the parts of the day, so your times can differ from those of the person who sent the link.", true);
  // Whoever opens the link sees what the sender saw. A part left out means the page's standard, not what an earlier visit left behind.
  acrossPlaces = ["longest", ...Object.keys(FAIRNESS_SENTENCES)].includes(linked.get("trip")) ? linked.get("trip") : "average";
  const within = Math.round(Number(linked.get("within"))); state.filterMinutes = within > 0 && within <= 1440 ? within : 0;
  if (!isLoaded) { state.awayPlaces = []; state.places = list.places.map((place) => ({ identifierText: place.identifierText, tile: tiles.ofIdText(place.identifierText), name: place.name, weight: place.weight, ...nearOf(place) })); state.selection = null; }
  return true;
}
// Trial "look": a link to one spot of the map ("look here"). It holds the middle of the chosen tile and nothing of the sender's places;
// whoever opens it sees the time from the own places, which stay in the own browser.
let spot = null;
const spotInAddress = () => { const [latitude, longitude] = String(new URLSearchParams(location.hash.slice(1)).get("spot") || "").split(",").map(Number); return (trialChoice("look") === "on" || trialChoice("copy") === "on") && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? [latitude, longitude] : null; };
function linkToSpot(tile) {
  const [latitude, longitude] = tiles.point(tile);
  return location.origin + location.pathname + [linkFragment() || "#", "spot=" + (latitude / 1e7).toFixed(4) + "," + (longitude / 1e7).toFixed(4), trialFragmentPart()].filter(Boolean).join("&").replace("#&", "#");
}
async function shareSpot() {
  const button = element("spotButton"), url = linkToSpot(state.selection.tile);
  if (navigator.share && isPhoneDevice()) { navigator.share({ url }).catch(() => { /* closed again */ }); return; }
  try { await navigator.clipboard.writeText(url); } catch (error) { prompt("Copy this link:", url); return; }
  button.textContent = "Link copied"; clearTimeout(shareSpot.timer); shareSpot.timer = setTimeout(() => { button.textContent = "Show this spot to others"; }, 2500);
}
// Shows the spot of a link, with the visitor's own places in view if there are any.
async function showSpot() {
  if (!spot || !(await selectPoint(spot[0], spot[1], "", false))) return;
  const points = state.places.map((place) => tiles.point(place.tile).map((value) => value / 1e7));
  mapView.setHere({ latitude: spot[0], longitude: spot[1], name: "Look here" });
  // Clear of the card, which on phones lies on the upper half of the map, and on wide screens at the left.
  const isNarrow = narrowScreen.matches, height = mapView.map.getContainer().clientHeight;
  mapView.map.fitBounds(boundsAround([...points, spot]), { padding: isNarrow ? { top: Math.min(400, height * 0.5), bottom: Math.min(210, height * 0.27), left: 40, right: 40 } : { top: 80, bottom: 80, left: 420, right: 80 }, maxZoom: settings.zoomAfterAdding, duration: 0 });
}
// Trial "copy": this spot as a message for the others: its name, a link to it and, from two places on, the average in steps of half an hour. Never one person's
// time, and with one place none at all: a few such messages would narrow a home in the country down to some hundred residents (research/after-the-spot.md).
// Each person counts the same here: with 10 to 1 the average would be the time of one of them. House numbers are left out.
// The text is seen, and can be changed, before it is copied; nothing leaves the page by itself.
const halfHours = (minutes) => { const steps = Math.max(1, Math.round(minutes / 30)), hours = Math.floor(steps / 2); return steps === 1 ? "half an hour" : steps === 2 ? "1 hour" : hours + (steps % 2 ? "½" : "") + " hours"; };
function averageToShare(tile, jobs) {
  if (new Set(jobs.map((job) => job.tile)).size < 2) return NaN;
  if (placeTimesReady() && jobs.length <= settings.placesNamedPerTile) { const parts = partsThatCount(); return jobs.reduce((sum, job) => sum + regionMap.timeAt(keyOf(job), tile, parts), 0) / jobs.length; }
  return longestShown() || fairnessShown() || new Set(jobs.map((job) => job.weight)).size > 1 ? NaN : valueAt(tile);
}
function textOfCard(tile) {
  const jobs = jobsAt(tile), value = valueAt(tile); if (!shares || !jobs.length || jobs.length < wantedJobs().length || value === null || regionMap.isApartAt(tile)) return "";
  const day = kindLabel(state.kindOfDay) + ", " + (nowPart() ? nowPart().name : state.activeDaypart >= 0 ? state.dayparts[state.activeDaypart].name + (hoursAreOwn() ? ", " + (hoursInWords() || "own hours") : "") : hoursAreOwn() ? "average over " + (hoursInWords() || "some hours of the day") : nightIsApart() ? "average by day" : "average of all hours");
  const average = averageToShare(tile, jobs), name = nameToShare(element("selectionName").textContent), way = state.direction === "to" ? "to" : "from";
  return [name + (average === average ? " (" + day + ")" : ""), average === average ? "about " + halfHours(average) + " on average " + way + " our " + jobs.length + " places, by public transport" : "", linkToSpot(tile)].filter(Boolean).join("\n");
}
let textFor = "";                                     // what the text in the open box was made for; what the visitor has changed in it stays until then
function renderText() {
  const button = element("textButton"), box = element("textBox"), selection = state.selection, text = trialChoice("copy") === "on" && selection && !state.places.some((place) => place.tile === selection.tile) ? textOfCard(selection.tile) : "";
  button.hidden = !text; if (!text) { box.hidden = true; textFor = ""; }
  button.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden && textFor !== text) { textFor = text; element("textToCopy").value = text; element("textToCopy").rows = Math.min(8, text.split("\n").length + 1); }
}
async function copyText() {
  const field = element("textToCopy"), button = element("textCopy");
  try { await navigator.clipboard.writeText(field.value); } catch (error) { field.focus(); field.select(); button.textContent = "Now copy the marked text"; return; }
  button.textContent = "Copied"; clearTimeout(copyText.timer); copyText.timer = setTimeout(() => { button.textContent = "Copy"; }, 2500);
}
async function copyLink() {
  const link = linkToShownList(), button = element("listLink");
  if (!hoursAreUsual()) showFinderNote("The link opens with the usual parts of the day, so others can see other times than you do now.", true);
  let isCopied = false;
  try { await navigator.clipboard.writeText(link); isCopied = true; } catch (error) { /* no clipboard: the link is shown to copy by hand */ }
  if (!isCopied) { prompt("Copy this link:", link); return; }
  button.textContent = "Link copied"; clearTimeout(copyLink.timer); copyLink.timer = setTimeout(() => { button.textContent = "Copy link"; }, 2500);
}
// Trial "undo": a place taken away by its cross can be brought back for a while, with its name, its weight and its number.
let undoable = null;                                 // what the places and lists were just after; any other change ends the offer
const listsAndPlaces = () => JSON.stringify([state.places.map(keptPlace), state.awayPlaces, state.ownLists]);
function removePlace(index) {
  const [place] = state.places.splice(index, 1);
  undoable = null; placesChanged();
  if (trialChoice("undo") !== "on") return;
  undoable = listsAndPlaces();
  showFinderNote("Removed " + place.name + ".", true, { label: "Undo", run: () => { undoable = null; showFinderNote(""); state.places.splice(index, 0, place); placesChanged(); } });
  finderNoteTimer = setTimeout(() => { undoable = null; element("finderNote").hidden = true; }, 15000);
}
function loadList(list) {
  const away = list.isAway ? list.places.filter((place) => tileOfKept(place) < 0) : [];
  if (list.isAway) list = { places: list.places.filter((place) => tileOfKept(place) >= 0).map((place) => ({ identifierText: tiles.idText(tileOfKept(place)), name: String(place.name || "Place").slice(0, 80), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1, ...nearOf(place) })) };
  state.awayPlaces = away;
  state.places = list.places.map((place) => ({ identifierText: place.identifierText, tile: tiles.ofIdText(place.identifierText), name: place.name, weight: place.weight, ...nearOf(place) }));
  state.selection = null;
  placesChanged();
  if (state.places.length) showPlaces(40, 0);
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
  addEventListener("hashchange", () => { const linked = linkInAddress(); if (linked && openLinkedList(linked)) { switchesChanged(); renderDayparts(); placesChanged(); showPlaces(40, 0); } if (spotInAddress()) { spot = spotInAddress(); showSpot(); } followAddress(); });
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
    const places = state.places.map((place) => ({ identifierText: place.identifierText, name: place.name, weight: place.weight, ...nearOf(place) })), existing = state.ownLists.findIndex((list) => list.name === name);
    if (existing >= 0 && !confirm("Replace your list \u201c" + name + "\u201d?")) return;
    if (existing >= 0) state.ownLists[existing].places = places; else state.ownLists.push({ name, places });
    persist(); renderLists();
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
    state.ownLists.splice(current.index, 1); persist(); renderLists();
  };
  element("heldBackButton").onclick = () => { heldBack = false; placesChanged(); };
  element("meetingButton").onclick = () => { state.direction = "from"; switchesChanged(); };
  element("storedDelete").onclick = async () => { await regionMap.clearKept(); renderStoredNote(); };
}
// The prestored lists give each place as a point; the place is the tile that contains it.
async function loadPrestoredLists() {
  const { lists = [] } = await downloadJson(settings.prestoredListsFile);
  await tiles.bring(lists.flatMap((list) => list.places.map(({ latitude, longitude }) => [latitude, longitude])));
  prestoredLists = lists.map((list) => ({ name: String(list.name), places: list.places.map((place) => {
    const tile = tiles.at(place.latitude, place.longitude);
    return tile < 0 ? null : { identifierText: tiles.idText(tile), name: String(place.name), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 };
  }).filter(Boolean) })).filter((list) => list.places.length);
  renderLists();
}
function renderMarkers() {
  mapView.setPlaceMarkers(state.places.map((place, index) => ({ latitude: tiles.point(place.tile)[0] / 1e7, longitude: tiles.point(place.tile)[1] / 1e7, label: String(index + 1), title: place.name })), "ring", "outline");
  mapView.setMarkerColour(settings.markerColour);
  mapView.setPlaceOutlines(state.places.map((place) => tiles.outline(place.tile)));
  renderStrip();
  mapView.setGroundIsGrey(trialChoice("ground") === "grey");
  document.body.classList.toggle("loudMainTime", trialChoice("cardtime") === "large"); document.body.classList.toggle("cardOnMap", trialChoice("card") === "map"); document.body.classList.toggle("shortCard", isShortCard());
  document.body.classList.toggle("legendAsOnMap", trialChoice("legendcolours") === "map"); document.body.style.setProperty("--tileStrength", settings.hexagonOpacity);
  renderPlaceDots();
}
function placesChanged() { heldBack = false; if (example && !state.places.includes(example)) example = null; persist(); renderExample(); renderPlaces(); renderLists(); renderMarkers(); refreshAfterThisFrame(); outlinesOfPlaces().then(() => { renderPlaces(); renderSelection(); }).catch(() => { /* without outlines a place has no country */ }); }

// ---------------------------------------------------------------------------------------------------------------------
// Selecting a tile

function nameOfTile(tile) {
  const station = tiles.firstStation(tile), [latitude, longitude] = tiles.point(tile), name = tiles.stationName(tile);
  if (name) return "Near " + name;
  return stations && station >= 0 ? "Near " + placeNameOf(stations, station) : (latitude / 1e7).toFixed(4) + "° N, " + Math.abs(longitude / 1e7).toFixed(4) + (longitude < 0 ? "° W" : "° E");
}
// A place added before the names of the stations were there is called by its coordinates; it gets the name of its station when that is known.
const isCoordinates = (name) => /^\d+\.\d{4}° N, -?\d+\.\d{4}° [EW]$/.test(name);
function namePlaces() {
  let isChanged = false;
  const rename = (place, tile) => { if (!isCoordinates(place.name) || tile < 0) return; bringNameOf(tile); const station = stations ? tiles.firstStation(tile) : -1, name = tiles.stationName(tile) || (station >= 0 ? placeNameOf(stations, station) : ""); if (name) { place.name = name.slice(0, 80); isChanged = true; } };
  for (const place of state.places) rename(place, place.tile);
  for (const list of state.ownLists) if (!list.isAway) for (const place of list.places) if (isCoordinates(place.name)) rename(place, tiles.ofIdText(place.identifierText));
  if (isChanged) { persist(); renderPlaces(); renderLists(); renderMarkers(); renderCalculations(); renderStatus(); renderLegend(); renderSelection(); }
}
const nameOfJob = (job) => { const place = state.places.find((one) => one.tile === job.tile); return place ? place.name : job.name; };
// In the narrow rows of the card the city goes without saying where all places share it: "Hauptbahnhof Nord", "Zaunerstraße", not three times "München, H…".
const rowNameOf = (job) => { const name = nameOfJob(job), city = /^[^,]+, (?=.)/.exec(name); return city && state.places.length > 1 && state.places.every((place) => place.name.startsWith(city[0])) ? name.slice(city[0].length) : name; };
// Trial "whereabouts": where a tile lies, seen from a known town. A city within 40 km goes first, else the nearest town; beyond 100 km nothing is said.
let towns = null, townsLoading = null;
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function loadTowns() {
  if (!townsLoading) townsLoading = largerTowns().then((list) => {
    towns = [list.filter((town) => town.isCity), list.filter((town) => !town.isCity)];
    renderSelection();
  }).catch(() => { townsLoading = null; });
}
function whereLineOf(tile) {
  if (trialChoice("where") !== "on") return "";
  if (!towns) { loadTowns(); return ""; }
  const [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7), narrower = Math.cos(latitude * Math.PI / 180);
  const [city, town] = towns.map((list) => { let best = { distance: Infinity }; for (const one of list) { const north = (latitude - one.latitude) * 111.2, east = (longitude - one.longitude) * 111.2 * narrower, distance = Math.hypot(north, east); if (distance < best.distance) best = { name: one.name, north, east, distance }; } return best; });
  const chosen = city.distance <= 40 || city.distance <= 3 * town.distance ? city : town;
  if (chosen.distance > 100) return "";
  if (chosen.distance < (chosen === city ? 8 : 3)) return "in or near " + chosen.name;
  return Math.round(chosen.distance) + " km " + COMPASS[Math.round(Math.atan2(chosen.east, chosen.north) / (Math.PI / 4) + 8) % 8] + " of " + chosen.name;
}
// The name of a chosen point comes with its tile and with the names of the stations.
function nameSelection() { const { selection } = state; if (selection && !selection.named) selection.name = nameOfTile(selection.tile); }
// The small file of names of the tile's region is asked for by stationName; the names of all stations only where there is none.
function bringNameOf(tile) { if (tiles.stationName(tile) === undefined) loadStationNames(); }
// Trial "firsttap": without a place yet and far out, where a fingertip covers whole regions, a tap comes closer instead of choosing a tile.
function comesCloser(latitude, longitude) {
  const zoom = mapView.map.getZoom();
  if (trialChoice("firsttap") !== "closer" || state.places.length) return false;
  if (zoom >= settings.zoomToChoose) { showFinderNote(""); return false; }
  const next = zoom + settings.zoomPerTap;
  mapView.map.easeTo({ center: [longitude, latitude], zoom: next, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800 });
  showFinderNote(next >= settings.zoomToChoose ? "Now tap the exact spot." : "Closer. Tap your area again.");
  return true;
}
// A fingertip is wider than a coast: a tap by finger just beside the tiles counts for the nearest one, whatever its colour.
function landUnderFinger(latitude, longitude) {
  const tapped = [latitude, longitude], { map } = mapView;
  if (!tiles.isKnownAt(latitude, longitude) || tiles.at(latitude, longitude) >= 0) return tapped;
  const { x, y } = map.project([longitude, latitude]);
  for (let radius = 2; radius <= settings.nearMissPixels; radius += 2) {
    for (let step = 0; step < 16; step++) {
      const { lat, lng } = map.unproject([x + radius * Math.cos(step * Math.PI / 8), y + radius * Math.sin(step * Math.PI / 8)]);
      if (tiles.at(lat, lng) >= 0) return [lat, lng];
    }
  }
  return tapped;
}
let latestPoint = null;
// Resolves to whether there is a tile. The tiles around a point far from the view have to be loaded first.
async function selectTapped(latitude, longitude) {
  if (!(await selectPoint(latitude, longitude, "", false))) return;
  const selection = state.selection; if (!selection) return;
  selection.isFromMap = true; sawTimeOf(selection.tile);
  selection.isTapped = true; selection.tappedAt = performance.now(); keepTappedInView();
  for (const name of ["dragstart", "zoomstart"]) mapView.map.once(name, () => { selection.isTapped = false; });
}
async function selectPoint(latitude, longitude, name, moveMap) {
  const point = (latestPoint = {}), around = [[latitude, longitude]];
  if (!tiles.isKnownAt(latitude, longitude)) await tiles.bring(around);
  if (point !== latestPoint) return false;
  const tile = tiles.at(latitude, longitude);
  if (tile < 0) { showFinderNote("No travel times here: this spot is on water, or in an area this page has no timetables for."); return false; }
  state.selection = { tile, name: name || nameOfTile(tile), named: Boolean(name), latitude, longitude }; noteTapped(state.selection);
  if (moveMap) showTile(tile);
  showValues(true); bringNameOf(tile);
  loadOutlinesAt(countryIndex, around).then(() => { if (point === latestPoint) renderSelection(); }).catch(() => { /* the card then names no gaps */ });
  return true;
}
// The lines a tile shows: its value, then the places with their own times, as far as their results are in memory. With
// many places the selected tile (detailed) names only the three nearest and the three farthest, and a tile under the
// pointer just says how many places count. A long list keeps only its sums, so there the places are not named at all.
// Whether hours of the night (23 to 5) are among those that count now.
const nightCounts = () => Boolean(shares) && [23, 0, 1, 2, 3, 4].some((hour) => shares[hour] > 0);
const answersAtOnce = (tile) => trialChoice("cardnow") === "on" && !isComparing() && !regionMap.isApartAt(tile) && regionMap.wholeValueAt(tile) === null && regionMap.wholeValueAt(tile, "whole") !== null;
// orShown: the value of the large tile that is drawn there will do; it is called "about".
// Trials "cardnow" and "shortcard": no "average" of only some of the places, as it stands there for a moment after a tap on phones.
const isPartial = (tile) => (isShortCard() || trialChoice("cardnow") === "on") && placeTimesReady() && !isComparing() && valueAt(tile) !== null && regionMap.wholeValueAt(tile) === null && !regionMap.isApartAt(tile);
function valueLines(tile, detailed, orShown = !detailed) {
  const lines = [], value = detailed && !orShown && isPartial(tile) ? null : valueAt(tile, orShown);
  if (!hasValues()) return lines;
  if (isTheOnlyPlace(tile)) return ["This is your place. Tap anywhere else to see how long it takes " + (state.direction === "to" ? "from there." : "to get there.")];
  // Trial "cardnow": what the visitor has tapped is already coloured, so the card can say that much at once, until the exact value is there.
  if (value === null) return detailed && !orShown && answersAtOnce(tile) ? valueLines(tile, true, "whole") : ["calculating…"];
  const counted = jobsAt(tile, orShown), many = counted.length > settings.placesNamedPerTile;
  // The number is a mean over many departures, not one journey: the card and the tooltip say so beside it.
  if (value !== value && regionMap.isApartAt(tile)) { lines.push("Not connected with " + (countedJobs.length > 1 ? "all your places" : "your place") + " yet."); return lines; }
  // Trial "fairness": the minutes of "Short and fair" are no trip anybody makes, so the average stands before them. Large is always what the map shows.
  const fair = fairnessShown(), own = isFairnessOn() && isSeveralOn(counted.length) ? fairTimesAt(tile, counted, orShown) : null, main = detailed && (own || fair !== "fairness") ? "<b class=\"mainTime\" style=\"--here:" + colourOnMap(value, own ? own.fairness : NaN) + "\">" : "<b>";
  const fairnessLine = !own ? "" : own.fairness === own.fairness ? "Fairness " + (fair === "fairness" ? main : "<b>") + Math.round(own.fairness) + "%</b>" : NO_FAIRNESS;
  if (fair === "fairness" && own) lines.push(fairnessLine);
  lines.push((orShown && value === value && (orShown === "whole" || regionMap.isStandIn(tile)) ? "about " : "") + (fair && value === value ? "<b>" : main) + minutesText(fair === "fair" && own && value === value ? own.average : value) + "</b>" + (value === value ? (longestShown() ? " for the longest trip, on average" : " on average") + (nowPart() ? ", " + nowPart().name : hoursAreOwn() ? ", your own hours" : nightCounts() ? ", nights included" : nightIsApart() && !isShortCard() ? " by day" : "") : ""));
  if (fair === "fair" && own && value === value) lines.push("counts as " + main + minutesText(value) + "</b>, as trips are unequal");
  if (differenceLine(tile, value)) lines.unshift(differenceLine(tile, value));
  if (detailed && !isShortCard() && nightLineOf(tile)) lines.push(nightLineOf(tile));
  if (placeTimesReady() && isSeveralOn(counted.length) && (!many || detailed)) {
    const parts = partsThatCount(), each = counted.map((job) => ({ job, minutes: regionMap.timeAt(keyOf(job), tile, parts, orShown) }));
    // Compared, the places keep the order of the list, so that two cards can be read side by side.
    if (!isComparing()) each.sort((first, second) => (second.minutes === second.minutes ? second.minutes : Infinity) - (first.minutes === first.minutes ? first.minutes : Infinity) || 0);
    // Longest first, each with a bar in the colour of its time: who travels far is seen before it is read.
    const most = Math.max(1, ...each.map((entry) => entry.minutes || 0)), then = detailed ? timesBefore(tile) : null;
    return lines.concat("<span class=\"eachTime\">" + each.map((entry) => { const isKnown = entry.minutes === entry.minutes;
      const own = isComparing() && tile !== here.tile ? entry.minutes - regionMap.timeAt(keyOf(entry.job), here.tile, parts) : NaN;
      if (own === own) return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + "</span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span> <span class=\"eachDifference\">" + quickerOrSlower(own) + "</span>";
      if (then && then.has(entry.job) && isKnown) return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + (entry.job.weight !== 1 ? " · weight " + entry.job.weight : "") + "</span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span> <span class=\"eachDifference\">" + lessOrMore(Math.round(entry.minutes) - Math.round(then.get(entry.job))) + "</span>";
      return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + (entry.job.weight !== 1 ? " · weight " + entry.job.weight : "") + "</span> <span class=\"eachBar\"><i style=\"width:" + (isKnown ? Math.max(2, 100 * entry.minutes / most) : 100).toFixed(0) + "%;background:" + (!isKnown ? NO_CONNECTION_COLOUR : showsWindow() ? "var(--muted)" : colourOf(entry.minutes)) + "\"></i></span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span>"; }).join(" ") + "</span>", fair !== "fairness" && fairnessLine ? fairnessLine : []);
  }
  const hours = many && !detailed ? null : counted.map((job) => regionMap.hoursAt(keyOf(job), tile, orShown));
  if (!hours || hours.some((hoursOfPlace) => !hoursOfPlace)) { if (counted.length > 1) lines.push("weighted mean over " + counted.length + " places"); return lines; }
  const entries = counted.map((job, index) => ({ job, minutes: minutesOfTile(hours[index], 0, shares) }));
  const line = (entry) => arrow(entry.job.direction) + " " + escapeText(nameOfJob(entry.job)) + ": " + minutesText(entry.minutes >= settings.noConnectionMinutes ? NaN : entry.minutes) + (counted.length > 1 && (!many || entry.job.weight !== 1) ? " · weight " + entry.job.weight : "");
  if (!many) return lines.concat(entries.map(line));
  entries.sort((first, second) => first.minutes - second.minutes);
  return lines.concat("weighted mean over " + entries.length + " places", "<span class=\"quietText\">nearest</span>", entries.slice(0, 3).map(line), "<span class=\"quietText\">farthest</span>", entries.slice(-3).reverse().map(line)).flat();
}
// Trial "wait": the time without what passes before setting out, for whoever goes just in time for a departure. Whichever way the journeys go, that is at their start: at the place or in this tile.
function waitOf(tile) {
  const counted = jobsAt(tile), value = valueAt(tile); if (fairnessShown() || !shares || !(value > 0) || isComparing() || !counted.length || counted.length < wantedJobs().length) return NaN;
  const waits = counted.map((job) => { const seconds = regionMap.waitsAt(keyOf(job), tile); return seconds ? minutesOfTile(seconds, 0, shares) / 60 : NaN; });
  let wait = 0, all = 0;
  if (longestShown()) { const times = counted.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount())); wait = waits[times.indexOf(Math.max(...times))]; }
  else { counted.forEach((job, index) => { wait += job.weight * waits[index]; all += job.weight; }); wait /= all; }
  return wait;
}
function waitLineOf(tile) {
  if (trialChoice("wait") !== "on") return "";
  const wait = waitOf(tile), value = valueAt(tile);
  const time = "about " + minutesText(value - wait), isGroup = jobsAt(tile).length > 1 && state.direction === "from";
  return wait >= 0.5 ? isGroup ? time + " if everyone checks the timetable" : "on average " + time + " if you check the timetable" : "";
}
// Trial "slow" (slow.js): what the time is made of. For the longest trip only that one counts.
function slowOf(tile) {
  const counted = jobsAt(tile), value = valueAt(tile);
  if (trialChoice("slow") !== "on" || fairnessShown() || !shares || !(value > 0) || isComparing() || isTheOnlyPlace(tile) || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return null;
  const times = longestShown() ? counted.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount())) : null, chosen = times ? [counted[times.indexOf(Math.max(...times))]] : counted;
  const parts = chosen.map((job) => { const waits = job && regionMap.waitsAt(keyOf(job), tile), walks = job && regionMap.endWalksAt(keyOf(job), tile); return waits && walks ? { ...slowPartsOf(waits, walks, shares), weight: job.weight } : null; });
  return parts.every(Boolean) ? slowMinutes(parts, value) : null;
}
function slowLineOf(tile) { const found = slowOf(tile), line = found ? slowLine(found, state.direction === "from", minutesText) : ""; return line ? "<span class=\"quietText slowLine\">" + escapeText(line) + "</span>" : ""; }
// Trial "usual" (usual.js): the place whose trip lies farthest from what is usual for its distance. What is usual was counted for Mon–Thu with every ticket, between
// towns of one country, so anything else says nothing. Both times are the plain average from 6 to 22 h, whatever hours the card counts.
const NO_LINE = { html: "", unusual: 0 };
const dayMean = (hours) => (hours ? hours.slice(6, 22).reduce((sum, one) => sum + one, 0) / 16 : NaN);
function usualOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("usual") !== "on" || !shares || isComparing() || fairnessShown() || state.kindOfDay !== "weekday" || state.ticketMode !== "all" || state.activeDaypart >= 0 || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return null;
  const country = keyOfTile(tile), [latitude, longitude] = tiles.point(tile).map((one) => one / 1e7); if (!country) return null;
  const found = counted.map((job) => {
    if (keyOfTile(job.tile) !== country) return null;
    const [north, east] = tiles.point(job.tile).map((one) => one / 1e7), km = 111.2 * Math.hypot(north - latitude, (east - longitude) * Math.cos((north + latitude) * Math.PI / 360)), own = unusualTime(country, km, dayMean(regionMap.hoursAt(keyOf(job), tile)));
    return own ? { ...own, km, job, country } : null;
  }).filter(Boolean);
  return found.sort((one, other) => other.unusual - one.unusual || Math.abs(Math.log(other.ratio)) - Math.abs(Math.log(one.ratio)))[0] || null;
}
function usualLineOf(tile) {
  const found = usualOf(tile); if (!found) return NO_LINE;
  const words = usualWords(found.ratio) + " for " + roundKilometres(found.km) + " km in " + (found.country === HOME_KEY ? "Germany" : countryNames([found.country])), isOne = wantedJobs().length === 1;
  return { html: "<span class=\"quietText usualLine\">" + (isOne ? words[0].toUpperCase() + words.slice(1) : "<span translate=\"no\">" + escapeText(shortNameOf(nameOfJob(found.job))) + "</span>: " + words) + "</span>", unusual: found.unusual };
}
// The clocks at the start and at the goal of a trip, in hours ahead of Central European Time, on which all trips run.
const aheadAt = (tile) => { const key = keyOfTile(tile); return key && key !== HOME_KEY ? hoursAhead(key) : 0; }, clocksOf = (job, tile) => (state.direction === "from" ? [job.tile, tile] : [tile, job.tile]).map(aheadAt);
// Trial "daylight" (daylight.js): until when one has to leave to be there before today's sunset. With several places the one that has to leave first.
function daylightLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("daylight") !== "on" || isComparing() || fairnessShown() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => {
    const walks = regionMap.endWalksAt(keyOf(job), tile), goal = state.direction === "from" ? tile : job.tile, key = keyOfTile(goal); if (!walks || !key) return null;
    const timeZone = key === HOME_KEY ? "Europe/Berlin" : countryIndex.countries[key].time_zone, [year, month, day] = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date()).split("-").map(Number), [latitude, longitude] = tiles.point(goal).map((one) => one / 1e7), sun = sunAt(year, month, day, latitude, longitude);
    if (typeof sun === "string") return { job, sun };
    const [leaveAhead, arriveAhead] = clocksOf(job, tile), sunset = (secondsIn(sun.down, timeZone) + 21 * 3600) % 86400 + 3 * 3600, leave = lastThereBy(walks.trips, sunset - 3600 * arriveAhead); return { job, sunset, leave: leave === null ? null : leave + 3600 * leaveAhead, isNear: walks.onFoot < 3600 || valueAt(tile) < 60 };
  });
  if (all.some((one) => !one || one.sun === "light" || one.isNear)) return NO_LINE;
  const { job, sun, sunset, leave } = all.sort((one, other) => (one.leave ?? -1) - (other.leave ?? -1))[0], exact = sunset && Math.floor(sunset / 3600) % 24 + ":" + String(Math.round(sunset % 3600 / 60)).padStart(2, "0");
  const words = sun === "dark" ? "the sun does not rise there these days" : leave === null || leave < 5 * 3600 ? "there before sunset, " + exact + ", only if you leave before 5:00" : "there before sunset, " + exact + ", if you leave by " + clock(leave);
  return { html: "<span class=\"quietText daylightLine\">" + (all.length === 1 || sun === "dark" ? words[0].toUpperCase() + words.slice(1) : (state.direction === "from" ? "From " : "To ") + "<span translate=\"no\">" + escapeText(shortNameOf(nameOfJob(job))) + "</span>: " + words) + "</span>", unusual: 0 };
}
// Trial "goodfor" (purpose.js): an evening, a day out, or better stay the night. With several places the one with the longest trip decides, because everybody has to get home.
function goodforLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("goodfor") !== "on" || isComparing() || fairnessShown() || isTheOnlyPlace(tile) || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => { const walks = regionMap.endWalksAt(keyOf(job), tile); return walks && goodFor(walks.trips, walks.onFoot, clocksOf(job, tile)[0]); }); if (all.some((one) => !one)) return NO_LINE;
  const order = ["evening", "day", "short", "night"], last = all.sort((one, other) => order.indexOf(other.kind) - order.indexOf(one.kind) || one.stay - other.stay)[0];
  return { html: "<span class=\"quietText goodforLine\">" + goodForWords(last) + (all.length > 1 && last.kind !== "night" ? ", for everyone" : "") + "</span>", unusual: 0 };
}
// Trial "overnight" (overnight.js): until when one has to leave to arrive the same day. With several places the one where it is over first.
function overnightLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("overnight") !== "on" || isComparing() || fairnessShown() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => { const walks = regionMap.endWalksAt(keyOf(job), tile); return walks && { job, found: lastSameDay(walks.trips, walks.onFoot, ...clocksOf(job, tile)) }; }); if (all.some((one) => !one)) return NO_LINE;
  const first = all.filter((one) => one.found).sort((one, other) => one.found.leave - other.found.leave)[0], words = first ? overnightWords(first.found, minutesText) : ""; if (!words) return NO_LINE;
  const name = "<span translate=\"no\">" + escapeText(shortNameOf(nameOfJob(first.job))) + "</span>";
  return { html: "<span class=\"quietText overnightLine\">" + (all.length === 1 ? words[0].toUpperCase() + words.slice(1) : (state.direction === "from" ? "From " : "To ") + name + ": " + words) + "</span>", unusual: rarity(keyOfTile(tile), "leave", first.found.leave / 60) };
}
// The lines of these trials as { key, html, unusual }: html is "" when there is nothing to say; unusual is 1 minus the share of the country's towns where such a line stands, for the rule that only the most
// unusual line stays on the card. What makes it slow counts either way, by waiting or by walking, hence twice.
function furtherLinesOf(tile) {
  const slow = slowOf(tile), country = keyOfTile(tile), rare = slow ? Math.max(rarity(country, "wait", slow.wait / slow.total), rarity(country, "walk", slow.walk / slow.total)) : 0;
  return [{ key: "goodfor", ...goodforLineOf(tile) }, { key: "daylight", ...daylightLineOf(tile) }, { key: "overnight", ...overnightLineOf(tile) }, { key: "usual", ...usualLineOf(tile) }, { key: "slow", html: slowLineOf(tile), unusual: Math.max(0, +(2 * rare - 1).toFixed(2)) }];
}
// Its button "Where does the time go?" follows the trips of a day through the timetable (trace.js), one place after the other, and never beside a calculation.
let spentFor = null;                                                    // { mark, place, count, minutes: what was found, or null; isDone }
const isCalculated = () => regionMap.state.isDone && !refreshWaits, markOfSpent = (tile) => [tile, longestShown(), ...shares, ...jobsAt(tile).map((job) => keyOf(job) + "=" + job.weight)].join("|");
async function findSpent(tile) {
  const mark = markOfSpent(tile), counted = jobsAt(tile), total = valueAt(tile), times = counted.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount())), chosen = longestShown() ? [times.indexOf(Math.max(...times))] : [...counted.keys()];
  const own = spentFor = { mark, place: 0, count: chosen.length, minutes: null, share: 0, isDone: false }, hours = shares.slice(), spent = [], isOver = () => spentFor !== own; renderSelection();
  let stop = () => {};
  try {
    const { stopTracing, timeSpent, traceTrips } = await import("./trace.js"); stop = stopTracing;
    for (const at of chosen) {
      const tracing = await regionMap.tracingOf(keyOf(counted[at]), tile); if (isOver()) return;
      if (!tracing) throw new Error("the times are not at hand");
      const time = timeSpent(await traceTrips(tracing, (share) => { if (isOver()) return; own.share = (own.place + share) / own.count; const line = element("selectionValues").querySelector(".spentShare"); if (line) line.textContent = " " + Math.round(100 * own.share) + "%"; }), hours); if (isOver()) return;
      spent.push({ weight: counted[at].weight, value: times[at], time }); own.place++; if (own.place < own.count) renderSelection();
    }
    own.minutes = spentMinutes(spent, total);
  } catch (error) { if (isOver()) return; }
  own.isDone = true; if (state.selection && state.selection.tile === tile) renderSelection();
}
// It ends when the card is closed, something else is chosen or the map is calculated again.
function dropSpent() { const tile = state.selection && state.selection.tile; if (!spentFor || (state.selection && isCalculated() && shares && spentFor.mark === markOfSpent(tile))) return; const isUnderWay = !spentFor.isDone; spentFor = null; if (isUnderWay) import("./trace.js").then(({ stopTracing }) => { if (!isTracing()) stopTracing(); }).catch(() => {}); }
function spentHtmlOf(tile) {
  if (!spentFor) return "<button id=\"spentButton\" class=\"spentButton\" type=\"button\"" + (isCalculated() && !isTracing() ? "" : " disabled") + ">Where does the time go?</button>";
  if (!spentFor.isDone) return "<span class=\"quietText\" role=\"status\">Following the trips of the day" + (spentFor.count > 1 ? ", place " + (spentFor.place + 1) + " of " + spentFor.count : "") + " …<span class=\"spentShare\" aria-hidden=\"true\">" + (spentFor.share ? " " + Math.round(100 * spentFor.share) + "%" : "") + "</span></span>";
  if (!spentFor.minutes) return "<span class=\"quietText\">The trips to this spot could not be taken apart.</span>";
  return "<span class=\"spentParts\">" + spentLines(spentFor.minutes, minutesText).map(([name, time, isPart]) => (isPart ? "<span>" + name + "</span><b>" + time + "</b>" : "<span class=\"quietText spentOf\">" + name + "</span><span class=\"quietText\">" + time + "</span>")).join("") + "</span>";
}
// Trial "without" (without.js): the button "What if a line didn't run?" searches the surroundings of the spot again without the line used most there, one place after the other.
let withoutFor = null;                                                  // { mark, place, count, found: per place { name, lines } or null; isDone }
const isTracing = () => Boolean((spentFor && !spentFor.isDone) || (withoutFor && !withoutFor.isDone));      // one search at a time
async function findWithout(tile) {
  const mark = markOfSpent(tile), counted = jobsAt(tile), hours = shares.slice(), own = withoutFor = { mark, place: 0, count: counted.length, share: 0, found: [], isDone: false }, isOver = () => withoutFor !== own, isFrom = state.direction === "from"; renderSelection();
  try {
    const [{ traceWithout }, { withoutLines, withoutMinutes }] = await Promise.all([import("./trace.js"), import("./without.js")]);
    for (const job of counted) {
      let tracing = null; for (let wait = 0; !tracing && wait < 40; wait++) { if (wait) await new Promise((resolve) => setTimeout(resolve, 250)); tracing = await regionMap.tracingOf(keyOf(job), tile); if (isOver()) return; }      // the trips at the spot are asked for only now
      if (!tracing) throw new Error("the times are not at hand");
      const value = regionMap.timeAt(keyOf(job), tile, partsThatCount()), found = withoutMinutes(await traceWithout(tracing, hours, (share) => { if (isOver()) return; own.share = Math.max(own.share, (own.place + share) / own.count); const line = element("selectionValues").querySelector(".withoutShare"); if (line) line.textContent = Math.round(100 * own.share) + "%"; }), value); if (isOver()) return;
      const [stop, next, insteadStop, insteadNext] = found ? await Promise.all([found.line.stop, found.line.next, found.instead ? found.instead.stop : -1, found.instead ? found.instead.next : -1].map((station) => tiles.stopName(station))) : []; if (isOver()) return;
      own.found.push({ name: shortNameOf(nameOfJob(job)), lines: found ? withoutLines(found, { stop, next, insteadStop, insteadNext }, isFrom, minutesText) : null }); own.place++; if (own.place < own.count) renderSelection();
    }
  } catch (error) { if (isOver()) return; console.error(error); own.found = []; }
  own.isDone = true; if (state.selection && state.selection.tile === tile) renderSelection();
}
function dropWithout() { const tile = state.selection && state.selection.tile; if (!withoutFor || (state.selection && isCalculated() && shares && withoutFor.mark === markOfSpent(tile))) return; const isUnderWay = !withoutFor.isDone; withoutFor = null; if (isUnderWay) import("./trace.js").then(({ stopTracing }) => { if (!isTracing()) stopTracing(); }).catch(() => {}); }
function stopWithout() { withoutFor = null; import("./trace.js").then(({ stopTracing }) => { if (!isTracing()) stopTracing(); }).catch(() => {}); renderSelection(); const button = document.getElementById("withoutButton"); if (button) button.focus({ preventScroll: true }); }
function withoutHtmlOf(tile) {
  if (trialChoice("without") !== "on" || regionMap.isLong() || fairnessShown() || !shares || !(valueAt(tile) > 0) || isComparing() || isTheOnlyPlace(tile) || !jobsAt(tile).length || jobsAt(tile).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  if (!withoutFor) return "<button id=\"withoutButton\" class=\"spentButton\" type=\"button\"" + (isCalculated() && !isTracing() ? "" : " disabled") + ">What if a line didn’t run?</button>";
  if (!withoutFor.isDone) return "<span class=\"quietText\" role=\"status\">Searching without the line used most here" + (withoutFor.count > 1 ? ", place " + (withoutFor.place + 1) + " of " + withoutFor.count : "") + " … <span class=\"withoutShare\" aria-hidden=\"true\">" + Math.round(100 * withoutFor.share) + "%</span></span> <button id=\"withoutStop\" class=\"spentButton\" type=\"button\">Stop</button>";
  if (!withoutFor.found.some(({ lines }) => lines)) return "<span class=\"quietText\">This could not be worked out for this spot.</span>";
  return "<span class=\"withoutLines\">" + withoutFor.found.map(({ name, lines }) => (withoutFor.count > 1 ? "<b translate=\"no\">" + escapeText(name) + "</b><br>" : "") + (lines ? lines.map(escapeText).join("<br>") : "This could not be worked out.")).join("<br>") + "</span>";
}
// Trial "longwalk": says only what is unusual. In which parts of the day at least half of the quickest trips have a walk of an hour and a half or more between this
// tile and its station, and how long the most used of these walks is: a real one, no average. Parts with about the same walk stand together.
const LONG_WALK_SECONDS = 5400;
function longWalkLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("longwalk") !== "on" || !shares || !(valueAt(tile) > 0) || isComparing() || longestShown() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  const found = counted.map((job) => regionMap.endWalksAt(keyOf(job), tile)); if (found.some((one) => !one)) return "";
  const { walks } = found[0], weights = counted.reduce((sum, job) => sum + job.weight, 0), isAlike = (one, other) => Math.abs(one - other) <= 0.2 * other;
  const parts = state.activeDaypart >= 0 ? [["", shares]] : state.dayparts.map((daypart, index) => [daypart.name, daypart.weight > 0 && hourShares(state.dayparts, index)]).filter(([, own]) => own), groups = [];
  for (const [name, own] of parts) {
    const long = walks.map((walk, entry) => (walk < LONG_WALK_SECONDS ? 0 : counted.reduce((sum, job, at) => sum + job.weight / weights * own.reduce((all, share, hour) => all + share * found[at].counts[24 * entry + hour] / 3600, 0), 0)));
    if (long.reduce((sum, share) => sum + share, 0) < 0.5) continue;
    const most = walks[long.indexOf(Math.max(...long))], share = long.reduce((sum, one, entry) => sum + (isAlike(walks[entry], most) ? one : 0), 0), walk = share < 0.5 ? 0 : most;      // 0: walks of quite different lengths
    const group = groups.find((one) => isAlike(walk, one.walk)); if (group) { group.names.push(name); group.share = Math.min(group.share, share); } else groups.push({ names: [name], walk, share });
  }
  if (!groups.length) return "";
  const where = " on foot at the " + (state.direction === "from" ? "end" : "start"), isAll = groups.length === 1 && groups[0].names.length === parts.length;
  const text = groups.map(({ names, walk, share }, at) => (isAll ? "" : names.join(", ") + ": ") + (share < 0.9 ? "often " : "") + (walk ? "about " + Math.round(walk / 3600 * manifest.walking.kilometres_per_hour) + " km" + (at ? "" : where) + " (" + minutesText(walk / 60) + ")" : "more than an hour" + (at ? "" : where))).join("; ");
  return text[0].toUpperCase() + text.slice(1);
}
// Trial "changes": what is different from the tile tapped before. This line says whether the average differs at all; beside each trip stands who
// travels less and who more (valueLines): two places of one colour can suit different people. null while there is nothing to set against.
function timesBefore(tile) {
  const before = tappedBefore;
  if (trialChoice("changes") !== "on" || !before || !state.selection || state.selection.tile !== tile || before.tile === tile || isRoughTap(before) || isRoughTap(state.selection) || isComparing() || !placeTimesReady() || state.places.some((place) => place.tile === before.tile)) return null;
  const jobs = wantedJobs().length, counted = jobsAt(tile); if (counted.length < jobs || jobsAt(before.tile).length < jobs) return null;
  const parts = partsThatCount(), times = new Map(counted.map((job) => [job, regionMap.timeAt(keyOf(job), before.tile, parts)]));
  return [...times.values()].every((time) => time === time) ? times : null;
}
const lessOrMore = (minutes) => (!minutes ? "the same" : minutesText(Math.abs(minutes)) + (minutes < 0 ? " less" : " more"));
function changesLineOf(tile) {
  const then = timesBefore(tile); if (!then) return "";
  // Both averages come from the single trips: the map's stored value can still belong to the view before.
  const parts = partsThatCount(), jobs = [...then.keys()], all = jobs.reduce((sum, job) => sum + job.weight, 0), valueOf = (timeOf) => (longestShown() ? Math.max(...jobs.map(timeOf)) : jobs.reduce((sum, job) => sum + timeOf(job) * job.weight, 0) / all);
  const value = valueOf((job) => regionMap.timeAt(keyOf(job), tile, parts)), difference = Math.round(value) - Math.round(valueOf((job) => then.get(job))), isEqual = Math.abs(difference) <= (value < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes);
  if (difference !== difference) return "";
  const name = (tappedBefore.named ? tappedBefore.name : nameOfTile(tappedBefore.tile)).replace(/^Near /, ""), isSameName = name === state.selection.name.replace(/^Near /, "");
  return "<span class=\"changesLine\">" + (longestShown() ? "Longest trip " : "On average ") + (isEqual ? "about equal to " : lessOrMore(difference) + " than ") + (isSameName ? "the spot before" : escapeText(name) + ", tapped before") + ":</span>";
}
// Trial "shortcard": the card says only what is unusual here; the rest stands behind "More", which stays open until "Less" is pressed.
let showsMore = false;
const isShortCard = () => trialChoice("shortcard") === "on";
// Clearly away from the tile's own time: by a part of it and by some minutes, or no connection at all where there is one otherwise.
const standsOut = (time, usual) => time !== time || (Math.abs(time - usual) > settings.unusualPart * usual && Math.abs(time - usual) >= settings.unusualMinutes);
// further: [{ html, isUnusual }], the most telling first. Returns the lines that stay and those behind "More".
function sortedOut(further) { const kept = further.filter((one) => one.html && one.isUnusual).slice(0, settings.mostUnusualLines); return { kept: kept.map((one) => one.html), rest: further.filter((one) => one.html && !kept.includes(one)).map((one) => one.html) }; }
// The tile's time in each part of the day, once every place is in. onlyUnusual: those that stand out; the night never does, it is nearly always longer.
function daypartLineOf(tile, onlyUnusual = false, orShown = false) {
  if (longestShown() || fairnessShown() || state.activeDaypart >= 0 || valueAt(tile, orShown) === null || jobsAt(tile, orShown).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  const nightNames = nightsApart().map((daypart) => daypart.name), parts = state.dayparts.map((daypart, index) => [daypart.name, hourShares(state.dayparts, index)]).filter(([, own]) => own).filter(([name, own]) => !onlyUnusual || (!nightNames.includes(name) && standsOut(regionMap.valueForShares(tile, own, orShown), valueAt(tile, orShown)))).map(([name, own]) => "<span class=\"daypartTime\">" + escapeText(name) + " <b>" + minutesText(regionMap.valueForShares(tile, own, orShown)) + "</b></span>");
  return parts.length > (onlyUnusual ? 0 : 1) ? "<span class=\"daypartTimes\">" + parts.join("") + "</span>" : "";
}
// "0 min to itself" says nothing: the tile of the only place is just named as that.
const isTheOnlyPlace = (tile) => state.places.length === 1 && state.places[0].tile === tile;
const escapeText = (text) => text.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[character]));
// Residents are counted in Germany and estimated elsewhere: an estimate says so and is rounded to two digits.
function residentsText(tile) {
  const residents = tiles.residents(tile);
  if (residents === null) return "";
  if (tiles.isHome(tile) || !residents) return residents.toLocaleString("en");
  const step = 10 ** Math.max(0, Math.floor(Math.log10(residents)) - 1);
  return "about " + (Math.round(residents / step) * step).toLocaleString("en");
}
// ON TRIAL (marks): spots the visitor marks to find them again, each with its time on the map. They are no places: they change no average.
// They stay in this browser, are never sorted or compared, and never travel in a link.
const MARKS_KEY = settings.storageKey + "-marks";
let marks = null;                                    // [{ latitude, longitude, name }]
function keptMarks() {
  if (marks) return marks;
  try { marks = JSON.parse(localStorage.getItem(MARKS_KEY) || "[]").filter((mark) => mark && Number.isFinite(mark.latitude) && Number.isFinite(mark.longitude)).map(({ latitude, longitude, name }) => ({ latitude, longitude, name: String(name || "").slice(0, 80) })); } catch (error) { marks = []; }
  return marks;
}
// Another tab may have changed the marks: read them again, or this tab would write its old ones over them. Without storage they stay as they are.
function readMarksAgain() { let kept = null; try { kept = localStorage.getItem(MARKS_KEY); } catch (error) { /* storage is switched off */ } if (kept === null) return; marks = null; if (state.selection) renderSelection(); else renderMarks(); }
addEventListener("storage", (event) => { if (event.key === MARKS_KEY) readMarksAgain(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) readMarksAgain(); });
const showsMarks = () => trialChoice("marks") === "on";
// Zoomed out the page works out no fine tiles: those of the marks in view are asked for.
const marksInView = () => { if (!showsMarks() || !mapView) return []; const bounds = mapView.map.getBounds(); return keptMarks().filter((mark) => bounds.contains([mark.longitude, mark.latitude])).map((mark) => tiles.at(mark.latitude, mark.longitude)).filter((tile) => tile >= 0); };
const markAt = (tile) => keptMarks().findIndex((mark) => tiles.at(mark.latitude, mark.longitude) === tile);
function toggleMark() {
  const { tile } = state.selection, at = markAt(tile), [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7);
  if (at >= 0) marks.splice(at, 1); else marks.push({ latitude, longitude, name: element("selectionName").textContent.slice(0, 80) });
  try { localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); } catch (error) { /* storage is switched off: they last until the page is closed */ }
  renderSelection();
}
// Under "Short and fair" the card names the average, so the mark does too.
function markTime(tile) { const value = regionMap.finalValueAt(tile) ?? NaN; if (value !== value || fairnessShown() !== "fair") return value; const own = fairTimesAt(tile, jobsAt(tile)); return own ? own.average : NaN; }
function renderMarks() {
  if (!tiles || !mapView) return;
  const shown = showsMarks() ? keptMarks() : [];
  mapView.setMarks(shown.map((mark) => { const tile = tiles.at(mark.latitude, mark.longitude), value = tile < 0 || !regionMap || !countedJobs.length ? NaN : markTime(tile); return { ...mark, time: value === value ? minutesText(value) : "", colour: value === value ? colourOfValue(value) : "" }; }),
    (number) => { const mark = marks[number]; selectTapped(mark.latitude, mark.longitude); });
}
// Trial "legendmark": the field of the legend's scale that the tile under the mouse, or else the tapped one, belongs to is lifted out: how good is that time?
function markLegend(tile, orShown) {
  const scale = element("legendScale"), value = tile >= 0 && !isComparing() && !fairnessShown() && !showsWindow() && !isTheOnlyPlace(tile) ? valueAt(tile, orShown) : null;
  let mark = scale.querySelector(".legendMark"); if (mark) mark.remove();
  if (trialChoice("legendmark") !== "on" || value === null || value !== value || regionMap.isApartAt(tile)) return;
  const field = scale.querySelectorAll(".legendBar span")[colourNumbersOf([value])[0]]; if (!field) return;
  const bar = field.parentElement, inside = field.getBoundingClientRect(), around = bar.parentElement.getBoundingClientRect();
  mark = document.createElement("div"); mark.className = "legendMark"; mark.setAttribute("aria-hidden", "true");
  mark.style.cssText = "left:" + (inside.left - around.left - 2) + "px;top:" + (inside.top - around.top - 3) + "px;width:" + (inside.width + 4) + "px;height:" + (inside.height + 6) + "px;background:" + field.style.background;
  bar.parentElement.append(mark);
}
// Trial "backcloses": the Back key of an Android phone, or Esc, closes what is open instead of leaving the map. The browser has this built in ("CloseWatcher"); where it is missing (Safari) nothing changes. The address and the steps back stay as they are.
let closer = null;
const openLayer = () => document.querySelector("#toScale, #twoAxes");
function watchClosing() {
  if (trialChoice("backcloses") !== "on" || !("CloseWatcher" in window)) { if (closer) { closer.destroy(); closer = null; } return; }
  if (!state.selection) { if (closer) { closer.destroy(); closer = null; } return; }
  if (closer) return;
  closer = new CloseWatcher();
  closer.onclose = () => {
    closer = null;
    // A view lying over the map goes first; it listens for Esc itself.
    if (openLayer()) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); watchClosing(); return; }
    element("selectionClose").click();
  };
}
// Esc belongs first to the search field and to a view lying over the map; then the card stays.
addEventListener("keydown", (event) => { if (closer && event.key === "Escape" && event.isTrusted && (openLayer() || (event.target.closest && event.target.closest("input, select, .searchResult")))) event.preventDefault(); }, true);
function renderSelection() {
  watchClosing();
  renderMarks();
  const card = element("selectionCard"), selection = state.selection;
  if (card.hidden !== !selection) { card.hidden = !selection; if (!hasSeenTime) renderStatus(); }
  renderExample();
  dropSpent(); dropWithout();
  if (example && selection) showFinderNote("");      // the visitor goes on by themselves
  if (!mapView) return;
  if (!selection) { mapView.setSelection(null); markLegend(-1); aroundFor = -1; drawAround(null); return; }
  mapView.setSelection(tiles.outline(selection.tile));
  markLegend(selection.tile); if (selection.isFromMap) sawTimeOf(selection.tile);
  const placeNumber = state.places.findIndex((place) => place !== example && place.tile === selection.tile);
  element("selectionName").textContent = placeNumber >= 0 ? state.places[placeNumber].name : selection.name;
  const isAbout = hasValues() && answersAtOnce(selection.tile), lines = valueLines(selection.tile, true); element("selectionValues").classList.toggle("isAbout", isAbout);
  const dayparts = placeNumber < 0 && lines.length && !isComparing() ? daypartLineOf(selection.tile, false, isAbout && "whole") : "", wait = waitLineOf(selection.tile) ? "<span class=\"quietText\">" + waitLineOf(selection.tile) + "</span>" : "", isShort = isShortCard() && lines.length > 0, walk = placeNumber < 0 && longWalkLineOf(selection.tile) ? "<span class=\"quietText\">" + escapeText(longWalkLineOf(selection.tile)) + "</span>" : "";
  const limits = lines.length ? limitsLineOf(selection.tile) : "";
  const [goodfor, daylight, overnight, usual, slow] = (lines.length ? furtherLinesOf(selection.tile) : [NO_LINE, NO_LINE, NO_LINE, NO_LINE, NO_LINE]).map(({ html }) => html);
  const changes = lines.length ? changesLineOf(selection.tile) : "";      // the heading of the "less" and "more" beside the places, so it stands right above them
  if (isTidy() && !isShort && wantedJobs().length === 1 && lines.length > 1 && !isComparing()) lines.pop();      // the only place and the same time once more
  if (!isShort) { if (lines.length) lines[0] += dayparts; if (changes) lines.splice(1, 0, changes); if (goodfor) lines.push(goodfor); if (daylight) lines.push(daylight); if (overnight) lines.push(overnight); if (usual) lines.push(usual); if (limits) lines.push(limits); if (slow) { const spent = spentHtmlOf(selection.tile); lines.push(...(spent.includes("spentParts") ? [spent] : [slow, spent])); } const without = withoutHtmlOf(selection.tile); if (without) lines.push(without); if (walk) lines.push(walk); if (wait) lines.push(wait); }
  // Trial "window": somebody looks for a place to meet there, so the residents come last, and the buttons change places (style.css).
  const residents = tiles.residents(selection.tile) && !isTidy() ? [residentsText(selection.tile) + " residents in this tile"] : [], gap = gapLineOf(selection.tile) ? [gapLineOf(selection.tile)] : [];
  let hasMore = false;
  if (isShort) {
    if (wantedJobs().length === 1 && lines.length > 1 && !isComparing()) lines.pop();      // the only place and the same time once more
    // Whoever knows a trip takes the average for a mistake, unless the card says how much of it is waiting at the start. With several places nobody has a trip to compare.
    const start = wantedJobs().length === 1 && !lines[0].startsWith("This is") ? waitOf(selection.tile) : NaN;
    const night = isTheOnlyPlace(selection.tile) ? "" : nightLineOf(selection.tile), unusual = dayparts && daypartLineOf(selection.tile, true, isAbout && "whole"), { kept, rest } = sortedOut([{ html: unusual, isUnusual: true }, { html: walk, isUnusual: true }, { html: start >= 0.5 ? "" : wait, isUnusual: false }, { html: night, isUnusual: false }, { html: residents[0], isUnusual: false }, { html: gap[0], isUnusual: (trialChoice("gaps") === "near" || isTidy()) && Boolean(townGapLineOf(selection.tile)) }]);
    // Behind "More" the parts of the day stand together, also the one that stood out.
    const further = [dayparts, ...rest].filter(Boolean); hasMore = further.length > 0;
    if (showsMore && dayparts) kept.splice(kept.indexOf(unusual), unusual ? 1 : 0);
    if (start >= 0.5) lines[0] += "<span class=\"startWait\">, " + minutesText(start) + " of it waiting<span> to depart</span></span>";
    // The room for the times of the places is kept from the start: nothing slides when they arrive.
    if (placeTimesReady() && !isComparing() && !isTheOnlyPlace(selection.tile) && !regionMap.isApartAt(selection.tile) && !lines.some((line) => line.includes("eachTime"))) lines.push("<span class=\"eachTime isComing\" aria-hidden=\"true\">" + wantedJobs().map((job) => "<span class=\"eachName\" translate=\"no\">" + escapeText(nameOfJob(job)) + "</span> <span class=\"eachBar\"></span> <span class=\"eachMinutes\">&nbsp;</span>").join(" ") + "</span>");
    lines[0] += kept.map((one) => (one.startsWith("<span class=\"daypartTimes") ? "" : "<br>") + one).join(""); if (changes) lines.splice(1, 0, changes); if (limits) lines.push(limits); if (showsMore) lines.push(...further);
  } else lines.push(...(showsWindow() ? [...gap, ...residents] : [...residents, ...gap]));
  const more = element("moreButton"); more.hidden = !hasMore; more.textContent = showsMore ? "Less" : "More"; more.setAttribute("aria-expanded", String(showsMore));
  const isSpot = Boolean(spot) && tiles.at(spot[0], spot[1]) === selection.tile;
  if (isSpot && !state.places.length) lines.unshift("<b>Somebody shows you this spot.</b> Search where you start, and you see how long it takes you.");
  element("spotButton").hidden = trialChoice("look") !== "on" || placeNumber >= 0;      // an own place is not passed on
  const markButton = element("markButton"), isMarked = showsMarks() && markAt(selection.tile) >= 0;
  markButton.hidden = !showsMarks() || (placeNumber >= 0 && !isMarked); markButton.textContent = isMarked ? "★ Marked · remove" : "☆ Mark this spot";
  const whereabouts = whereLineOf(selection.tile);
  if (whereabouts) lines.unshift("<span id=\"selectionWhere\" class=\"quietText\">" + escapeText(whereabouts) + "</span>");
  if (isTidy() && selection.detail && !state.places.length && !whereabouts) lines.unshift("<span class=\"quietText\">" + escapeText(selection.detail[0].toUpperCase() + selection.detail.slice(1)) + "</span>");      // the city that was searched: what and where it is
  if (isTidy() && placeNumber >= 0 && state.places.length > 1) lines.push("<span class=\"quietText\">Place " + (placeNumber + 1) + " of your list</span>");
  element("selectionValues").innerHTML = lines.join("<br>");
  const start = element("selectionValues").querySelector(".startWait"); const rows = start ? [...start.getClientRects()].map((one) => one.top) : []; if (rows.length && Math.max(...rows) - Math.min(...rows) > 4) start.lastElementChild.remove();      // narrow phones: one line
  if (selection.announcedTile !== selection.tile) { selection.announcedTile = selection.tile; element("side").scrollTop = 0; announce(element("selectionName").textContent + ". " + element("selectionValues").innerText.replace(/\n+/g, ". ")); }
  const button = element("addPlaceButton");
  button.hidden = isTidy() && placeNumber >= 0; button.disabled = placeNumber >= 0; button.textContent = placeNumber >= 0 ? "Place " + (placeNumber + 1) + " of your list" : state.places.length && !example ? "＋ Add as place" : state.direction === "to" ? "Show travel times to here" : "Show travel times from here";
  const compare = element("compareButton"), value = valueAt(selection.tile) ?? NaN, isComing = isShort && hasValues() && (valueAt(selection.tile) === null || isPartial(selection.tile));
  compare.disabled = isComing; compare.hidden = Boolean(fairnessShown()) || (value !== value && !isComing) || Boolean(here && here.tile === selection.tile) || (placeNumber >= 0 && countedJobs.length < 2); compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;
  renderText(); renderAround();
  // The box beside the mouse stands on the same tile: it says the same as the card.
  if (tooltipAt && !element("tooltip").hidden && tiles.at(tooltipAt[0], tooltipAt[1]) === selection.tile) showTooltip(...tooltipAt);
  keepTappedInView();
}
// Trial "tapped": on a phone the card lies over the map. When it covers the spot that was tapped, the map moves down, just far enough that the
// spot and the name above it stand under the card. The card grows while its times come in, so the map waits until the times are there and the
// height has stayed the same for a moment: one move, not three. No move any more after the visitor has moved the map.
let tappedTimer = 0;
function keepTappedInView() {
  clearTimeout(tappedTimer); const selection = state.selection;
  if (!selection || !selection.isTapped || (narrowScreen.matches ? trialChoice("tapped") !== "visible" : trialChoice("card") !== "map")) return;
  const height = element("selectionCard").clientHeight, isWaiting = hasValues() && valueAt(selection.tile) === null && performance.now() - selection.tappedAt < settings.tappedPatience;
  tappedTimer = setTimeout(() => {
    if (state.selection !== selection || !selection.isTapped) return;
    const card = element("selectionCard").getBoundingClientRect(), frame = element("map").getBoundingClientRect(), [latitude, longitude] = tiles.point(selection.tile);
    if (isWaiting || element("selectionCard").clientHeight !== height) { keepTappedInView(); return; }
    const { x, y } = mapView.map.project([longitude / 1e7, latitude / 1e7]), missing = card.bottom + settings.tappedRoom - (frame.top + y);
    // Trial "card": on a laptop the way to the right of the card is often the shorter one.
    const aside = card.right + settings.tappedRoomAside - (frame.left + x);
    if (!narrowScreen.matches) { if (missing > 1 && aside > 1) mapView.map.panBy(aside < missing ? [-aside, 0] : [0, -missing], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 }); return; }
    if (missing > 1 && frame.left + x < card.right) mapView.map.panBy([0, -missing], { duration: 300 });
  }, settings.tappedPause);
}
// Trial "around": the times of all homes in a circle around the chosen tile.
const AROUND_RADII = [0.5, 1, 2, 5]; let aroundFor = -1, aroundRadius = 1, aroundTimer = 0, aroundShown = "";
const aroundText = (radius) => (radius < 1 ? radius * 1000 + " m" : radius + " km");
function aroundRing(tile, radius) {
  const [latitude, longitude] = tiles.point(tile).map((degrees) => degrees / 1e7), ring = [];
  for (let step = 0; step <= 72; step++) { const turn = step * Math.PI / 36; ring.push([longitude + radius / (111.2 * Math.cos(latitude * Math.PI / 180)) * Math.sin(turn), latitude + radius / 111.2 * Math.cos(turn)]); }
  return ring;
}
function drawAround(ring) {
  const map = mapView.map, mark = ring ? String(ring[0]) : ""; if (mark === aroundShown && Boolean(map.getSource("around")) === Boolean(ring || map.getSource("around"))) return; aroundShown = mark;
  const data = { type: "FeatureCollection", features: ring ? [{ type: "Feature", geometry: { type: "LineString", coordinates: ring }, properties: {} }] : [] };
  if (map.getSource("around")) { map.getSource("around").setData(data); return; } if (!ring) return;
  map.addSource("around", { type: "geojson", data }); map.addLayer({ id: "around-edge", type: "line", source: "around", paint: { "line-color": "#fff", "line-width": 5 } }); map.addLayer({ id: "around", type: "line", source: "around", paint: { "line-color": "#111", "line-width": 2 } });
}
// Brings the circle into the part of the map that is not covered by the card, so near that every tile has its own time.
function showAround() {
  const ring = aroundRing(aroundFor, aroundRadius), box = [[Math.min(...ring.map((spot) => spot[0])), Math.min(...ring.map((spot) => spot[1]))], [Math.max(...ring.map((spot) => spot[0])), Math.max(...ring.map((spot) => spot[1]))]];
  const map = mapView.map, frame = map.getContainer().getBoundingClientRect(), card = element("selectionCard").getBoundingClientRect(), isOver = card.right > frame.left && card.left < frame.left + frame.width / 2 && card.width > 0.6 * frame.width;
  map.fitBounds(box, { padding: { top: 20 + (isOver ? Math.min(frame.height * 0.55, card.bottom - frame.top) : 0), bottom: 20 + frame.height * (isOver ? 0.08 : 0.02), left: 20, right: 20 }, maxZoom: 14 });
}
function renderAround() {
  let box = element("aroundBox");
  if (!box) {
    const rule = document.createElement("style"); rule.textContent = "[data-around-hides]{display:none!important}"; document.head.append(rule);
    box = document.createElement("div"); box.id = "aroundBox"; box.style.marginTop = "8px"; element("selectionCard").append(box);
    box.innerHTML = '<button type="button" id="aroundButton" class="quiet" aria-expanded="false" aria-controls="aroundPart">The area around it</button><div id="aroundPart" hidden><div id="aroundRadii" role="group" aria-label="Distance" style="display:flex;gap:6px;margin:8px 0"></div><div id="aroundTimes" role="status"></div></div>';
    for (const radius of AROUND_RADII) { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; button.textContent = aroundText(radius); button.dataset.radius = radius; button.onclick = () => { aroundRadius = radius; renderAround(); showAround(); }; element("aroundRadii").append(button); }
    element("aroundButton").onclick = () => { aroundFor = aroundFor === state.selection.tile ? -1 : state.selection.tile; renderAround(); if (aroundFor >= 0) showAround(); };
  }
  const tile = state.selection ? state.selection.tile : -1, isFit = trialChoice("around") === "on" && tile >= 0 && hasValues() && !isComparing(), isOpen = isFit && aroundFor === tile;
  box.hidden = !isFit; if (!isOpen) aroundFor = -1; element("aroundPart").hidden = !isOpen; element("aroundButton").setAttribute("aria-expanded", String(isOpen)); drawAround(isOpen ? aroundRing(tile, aroundRadius) : null);
  const isSmall = isOpen && element("selectionCard").getBoundingClientRect().width > 0.6 * mapView.map.getContainer().clientWidth; element("aroundButton").textContent = isSmall ? "Back to the card" : "The area around it";
  for (const part of element("selectionCard").children) if (part !== box && part.id !== "selectionClose" && !part.contains(element("selectionName")) && !part.contains(element("selectionClose"))) { if (isSmall) part.dataset.aroundHides = "1"; else delete part.dataset.aroundHides; }
  if (!isOpen) return;
  for (const button of element("aroundRadii").children) { const isIt = Number(button.dataset.radius) === aroundRadius; button.setAttribute("aria-pressed", String(isIt)); button.style.fontWeight = isIt ? "700" : ""; }
  // Every tile whose middle lies in the circle, found on a grid finer than the tiles.
  const [north, east] = tiles.point(tile).map((degrees) => degrees / 1e7), narrower = Math.cos(north * Math.PI / 180), step = Math.max(0.1, aroundRadius / 25), found = new Set(); let isMissing = false;
  for (let up = -aroundRadius; up <= aroundRadius; up += step) for (let across = -aroundRadius; across <= aroundRadius; across += step) { if (Math.hypot(up, across) > aroundRadius) continue; const one = tiles.at(north + up / 111.2, east + across / (111.2 * narrower)); if (one === undefined || one === null) isMissing = true; else if (one >= 0) found.add(one); }
  const homes = []; let people = 0;
  for (const one of found) {
    const [latitude, longitude] = tiles.point(one).map((degrees) => degrees / 1e7); if (Math.hypot((latitude - north) * 111.2, (longitude - east) * 111.2 * narrower) > aroundRadius) continue;
    const residents = tiles.residents(one); if (!residents) continue; const time = valueAt(one); if (time === null || time === undefined) { isMissing = true; continue; } homes.push([time === time ? time : Infinity, residents]); people += residents;
  }
  const times = element("aroundTimes"); if (isMissing) { times.textContent = "calculating…"; clearTimeout(aroundTimer); aroundTimer = setTimeout(renderAround, 400); return; }
  if (!people) { times.textContent = "Nobody lives within " + aroundText(aroundRadius) + "."; return; }
  homes.sort((one, other) => one[0] - other[0]);
  const timeOfShare = (share) => { let sum = 0; for (const [time, residents] of homes) { sum += residents; if (sum >= share * people) return time; } return homes[homes.length - 1][0]; }, said = (time) => (time === Infinity ? "no connection" : timeText(time)), parts = new Map();
  for (const [time, residents] of homes) { const colour = time === Infinity ? "#8c8c8c" : SHOWN_COLOURS[colourNumbersOf([time])[0]]; parts.set(colour, (parts.get(colour) || 0) + residents); }
  const low = said(timeOfShare(0.1)), high = said(timeOfShare(0.9));
  times.innerHTML = "<b>" + said(timeOfShare(0.5)) + "</b> for a typical home within " + aroundText(aroundRadius) + (homes.length < 2 ? ". Only one tile has homes." : low === high ? ", nearly the same for all." : ", for most between " + low + " and " + high + ".") + '<div style="display:flex;height:12px;margin:6px 0 4px;border-radius:3px;overflow:hidden">' + [...parts].map(([colour, count]) => '<i style="background:' + colour + ";width:" + (100 * count / people).toFixed(1) + '%"></i>').join("") + '</div><span class="note">about ' + Number(people.toPrecision(2)).toLocaleString("en") + " residents, by colour</span>";
}
// The ＋ beside a search result: it becomes a place at once, and the map shows it with its surroundings.
async function addResultAsPlace(result) {
  if (!(await selectPoint(result.latitude, result.longitude, result.label, false))) return;
  state.selection.near = result.near; state.selection.apart = apartOf(result);
  addSelectionAsPlace();
  if (state.places.length) showSurroundings();
  if (!spot && state.selection && state.places.some((place) => place.tile === state.selection.tile)) { state.selection = null; renderSelection(); }      // the map and the search are free for the next place
  element("searchInput").value = "";
}
// Says so when nothing joins the place added last to the others. That is known only once the station it lies at is.
let addedLast = null;
function tellWhenApart() {
  if (placesAreApart()) element("placesHint").textContent = APART_TEXT;
  const place = addedLast;
  if (!place || !countries || countedJobs.length < wantedJobs().length || !groupsOfCountedPlaces()) return;
  addedLast = null; renderPlaces();
  if (state.places.includes(place) && placesAreApart()) showFinderNote("Nothing connects " + place.name + " with the other places on this map yet, so the map stays grey.", true, { label: "Take it out again", run: () => { showFinderNote(""); state.places = state.places.filter((other) => other !== place); placesChanged(); } });
}
// Trial "example": as long as there is no place, one button shows the map at work, like an arcade machine that plays by itself until somebody does.
function renderExample() {
  let button = element("exampleButton");
  if (!button) {
    button = document.createElement("button"); button.id = "exampleButton"; button.type = "button"; button.className = "quiet"; button.textContent = "Show an example: " + settings.examplePlace.name;
    button.onclick = showExample; element("finderNote").after(button);
  }
  button.hidden = trialChoice("example") !== "on" || Boolean(state.places.length || state.awayPlaces.length || state.selection || spot);
}
async function showExample() {
  const { name, latitude, longitude, zoom } = settings.examplePlace;
  if (!(await selectPoint(latitude, longitude, name, false)) || state.places.length) return;
  addSelectionAsPlace(); [example] = state.places; persist();
  state.selection = null; renderSelection();
  mapView.map.jumpTo({ center: [longitude, latitude], zoom });
  showFinderNote("An example: how long it takes from " + name + ". Now search or tap your own place.", true);
}
// Two places of the same name in the list both say where they are, as hospitals mark two patients of one name on a ward: "Kassel, Bahnhofstraße 5",
// "Neustadt (Schleswig-Holstein)". Only what the search has said about them; a name without a namesake stays as it is.
const apartOf = ({ label, apart, detail }) => { const near = / near (.+)$/.exec(detail || ""), said = apart || (near ? { near: near[1] } : null); return said && { ...said, name: label }; };
const toldApart = ({ name, apart }) => { const { town, region, near } = apart || {}; return name.includes(town || region || near) ? name : town ? town + ", " + name : region ? name + " (" + region + ")" : near ? name + " near " + near : name; };
function tellNamesakesApart(place) {
  const alike = state.places.filter((other) => other.name === place.name);      // a third one of the name also counts when the first two have said already where they are
  if (alike.length < 2 && !state.places.some((other) => other !== place && other.apart && other.apart.name === place.name && other.name === toldApart({ name: place.name, apart: other.apart }).slice(0, 80))) return;
  const told = alike.map(toldApart); if (alike.length < 2 || new Set(told).size > 1) alike.forEach((other, index) => { other.name = told[index].slice(0, 80); });
}
function addSelectionAsPlace() {
  const { selection } = state;
  if (!selection || state.places.some((place) => place !== example && place.tile === selection.tile)) return;   // a loaded list may hold two places on one tile; by hand it is not offered
  const place = { identifierText: tiles.idText(selection.tile), tile: selection.tile, name: selection.name.replace(/^Near /, ""), weight: 1, ...nearOf(selection.named ? selection : { near: { isTapped: true } }) };
  addedLast = placesAreApart() ? null : place;
  if (example) { state.places = state.places.filter((other) => other !== example); showFinderNote(""); }
  state.places.push(place); closesWithTheMap = isTidy() ? place : null;
  tellNamesakesApart(place);
  placesChanged();
  // The search had brought the map to street level: back out to where the colours say something, with all places in view.
  // Only when the page moved the map there and the visitor has not moved it since. Not asked: how close the map is now, it may still be on its way there.
  if (mapView.isWhereThePageBroughtIt()) showSurroundings();
  if (spot) showSpot();                              // the question was how long it takes to there
}
// Trial "opening": a single place is shown closer, in the middle. In the wide view the land around a small town is nearly all one colour.
const opensCloser = (places) => trialChoice("opening") === "closer" && places.length === 1, zoomOfOnePlace = () => (narrowScreen.matches ? settings.zoomOfOnePlaceOnPhones : settings.zoomOfOnePlace);
const showPlaces = (padding, duration) => mapView.map.fitBounds(placesBounds(), { padding, maxZoom: opensCloser(state.places) ? zoomOfOnePlace() : settings.zoomAfterAdding, duration });
function showSurroundings() { showPlaces(40, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800); }

let tooltipAt = null;                                    // where the box beside the mouse stands: it is written again when the exact time is there
// aboveFinger: the box stands above the finger, which would cover it.
function showTooltip(latitude, longitude, x, y, aboveFinger) {
  tooltipAt = [latitude, longitude, x, y, aboveFinger];
  const tooltip = element("tooltip");
  if (!drawn) { tooltip.hidden = true; mapView.revealMarkers(x, y, -1, false, settings.markerPointing); return; }
  const index = tiles.at(latitude, longitude);
  mapView.revealMarkers(x, y, index < 0 ? -1 : state.places.findIndex((place) => place.tile === index), false, settings.markerPointing);
  if (index < 0) { tooltip.hidden = true; return; }
  markLegend(index, true); sawTimeOf(index);
  const lines = ["<span class=\"quietText\">" + escapeText(nameOfTile(index)) + "</span>", ...valueLines(index)];
  if (!hasValues()) lines.push(wantedJobs().length ? "calculating…" : "no travel times yet: add a place");
  tooltip.innerHTML = lines.join("<br>"); tooltip.hidden = false;
  const mapBox = element("map").getBoundingClientRect();
  tooltip.style.left = Math.min(mapBox.left + x + 14, window.innerWidth - tooltip.offsetWidth - 8) + "px";
  tooltip.style.top = Math.min(mapBox.top + y + 14, window.innerHeight - tooltip.offsetHeight - 8) + "px";
  if (aboveFinger) { tooltip.style.left = Math.max(8, Math.min(mapBox.left + x - tooltip.offsetWidth / 2, window.innerWidth - tooltip.offsetWidth - 8)) + "px"; tooltip.style.top = Math.max(8, mapBox.top + y - tooltip.offsetHeight - 44) + "px"; }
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
  if (new URLSearchParams(location.hash.slice(1)).has("trials") && !stripWasClosed()) tellTrials();
  const run = waitingForSearch; waitingForSearch = null; document.body.classList.remove("searchWaits");
  if (run) { showFinderNote(""); run(); }
}
// Trial "times": beside a search result stands the time the map shows there, in its colour, so that nobody has to choose it to see the time.
// Times the map has already stand there at once. The others are asked for after a pause, for the first results only, and not at all where data
// may cost money: with data saving on, on a mobile network, and on a phone whose browser does not tell the network.
let resultTimes = [], askedResults = [], resultTimesTimer = 0;      // [{ tile, element }], the entries on the screen; the tiles asked for
const askTimes = () => regionMap.time([...(timesOwnPlaces() ? state.places.map((place) => place.tile) : []), ...askedResults, ...marksInView()]);
function sparesData() {
  const line = navigator.connection, network = line && line.type && line.type !== "unknown" ? line.type : "";
  return Boolean(line && line.saveData) || network === "cellular" || (!network && matchMedia("(pointer: coarse)").matches);
}
function setAskedResults(next) { if (!next.length && !askedResults.length) return; askedResults = next; if (hasValues()) askTimes(); }
function pauseResultTimes() { clearTimeout(resultTimesTimer); setAskedResults([]); }
function timeResults(shown) {
  pauseResultTimes(); resultTimes = shown; renderResultTimes();
  if (shown.length && !sparesData()) resultTimesTimer = setTimeout(() => setAskedResults(shown.slice(0, settings.resultTimesAsked).map((one) => one.tile)), settings.resultTimesPause);
}
function renderResultTimes() {
  for (const { tile, element: line } of resultTimes) {
    const isOwn = state.places.some((place) => place.tile === tile), value = tile >= 0 && hasValues() && !isOwn ? regionMap.finalValueAt(tile) : null, isKnown = value !== null && value === value && value < settings.noConnectionMinutes;
    const own = isKnown && fairnessShown() === "fairness" ? fairTimesAt(tile, jobsAt(tile)) : null, fairness = own ? own.fairness : NaN;      // the number the card has in large
    line.textContent = isOwn ? "your place" : value === null || (value !== value && regionMap.isApartAt(tile)) ? "" : !isKnown ? "no connection" : fairnessShown() !== "fairness" ? minutesText(value) : fairness === fairness ? Math.round(fairness) + "% fair" : "";
    if (line.textContent === "no connection" && trialChoice("resultmaps") === "on") line.textContent = "no trip";      // beside the outline there is less room
    line.classList.toggle("isWord", !isKnown);
    line.style.setProperty("--here", isKnown && line.textContent ? colourOnMap(value, fairness) : "transparent");
  }
}
function setUpSearch() {
  const input = element("searchInput"), box = element("searchResults");
  let typingTimer = null, pickFirst = false;
  // isAsking: the question the list is waiting for. Closing the list ends it, so that a late answer does not open it again.
  let isAsking = null, shownFor = "", shownCount = 0;
  let timed = [];
  const hide = () => { isAsking = null; box.hidden = true; box.textContent = ""; timed = []; timeResults(timed); };
  const pick = (result) => { hide(); showFinderNote(""); input.blur(); selectPoint(result.latitude, result.longitude, result.label, true).then((isThere) => { if (isThere) { state.selection.near = result.near; state.selection.apart = apartOf(result); state.selection.detail = result.detail; renderSelection(); } if (isThere) element("addPlaceButton").focus({ preventScroll: true }); }); };
  // Entries on the screen are never made anew or moved for the same question: a finger may be on its way to one.
  function show(results, question, isWaiting) {
    const more = box.querySelector(".searchMore"); if (more) more.remove();
    if (box.hidden || shownFor !== question || box.childElementCount !== shownCount) { box.textContent = ""; shownFor = question; shownCount = 0; timed = []; }
    for (const result of results.slice(shownCount)) {
      const button = document.createElement("button"); button.type = "button"; button.className = "searchResult";
      const label = document.createElement("span"); label.textContent = result.label; label.translate = false;      // a translating browser would turn "Nice" and "Reading" into words
      const detail = document.createElement("small");
      const key = tiles.isKnownAt(result.latitude, result.longitude) && tiles.at(result.latitude, result.longitude) >= 0 ? keyOfTile(tiles.at(result.latitude, result.longitude)) : "", country = result.country || (key === HOME_KEY ? "Germany" : key ? countryNames([key]) : "");
      detail.textContent = [result.detail, country.replace(/^the /, "The ")].filter(Boolean).join(" · ");
      button.append(label, detail); button.onclick = () => pick(result);
      const add = document.createElement("button"); add.type = "button"; add.className = "addResult"; add.textContent = "＋"; add.title = "Add as place"; add.setAttribute("aria-label", "Add " + result.label + " as a place");
      add.onclick = () => { hide(); showFinderNote(""); input.blur(); addResultAsPlace(result); };
      if (trialChoice("times") === "results" && state.places.length) {      // its room is kept from the start: nothing moves when the time comes
        const time = document.createElement("span"); time.className = "resultTime"; button.classList.add("isTimed"); button.append(time);
        timed.push({ element: time, tile: tiles.isKnownAt(result.latitude, result.longitude) ? tiles.at(result.latitude, result.longitude) : -1 });
      }
      const row = document.createElement("div"); row.className = "resultRow"; row.append(button, add);
      if (trialChoice("resultmaps") === "on") { button.classList.add("hasPicture"); button.prepend(spotPicture(result, () => { const at = countryAt(countryIndex, result.latitude, result.longitude); return at ? { key: at, rings: countryIndex.countries[at].rings } : null; })); }
      box.append(row); shownCount++;
    }
    if (isWaiting) { const line = document.createElement("div"); line.className = "searchMore"; line.textContent = "Searching addresses…"; box.append(line); }
    box.hidden = !box.childElementCount; timeResults(timed);
  }
  async function run() {
    const question = input.value.trim();
    if (question.length < 3) { hide(); if (!searchIsReady && waitingForSearch) { waitingForSearch = null; document.body.classList.remove("searchWaits"); showFinderNote(""); } return; }
    if (!searchIsReady) { whenSearchIsReady(run); return; }
    const asking = (isAsking = {});
    const answer = await search(question, mapView.centre(), () => loadStationNames().then(() => stations || Promise.reject(new Error("no names"))), isOnMap, searchArea(),
      (results) => { const points = results.map((result) => [result.latitude, result.longitude]); return Promise.all([tiles.bring(points), loadOutlinesAt(countryIndex, points)]); },
      (early) => { if (input.value.trim() === question && isAsking === asking) { showFinderNote(""); show(early, question, true); } },
      (late) => { if (input.value.trim() === question && isAsking === asking && !box.hidden && shownFor === question) show(late, question); });
    if (!answer || isAsking !== asking || input.value.trim() !== question) return;
    show(answer.results, question); box.dataset.source = answer.source; box.dataset.question = question;
    if (answer.results.length) announce(answer.results.length + (answer.results.length === 1 ? " result" : " results") + ". Arrow down to choose.");
    // Italy is in the search for the sake of South Tyrol: Milan is then a town without a tile, and not among the results.
    const meant = townMeant(question); if (meant && !meant.isElsewhere && !tiles.isKnownAt(meant.latitude, meant.longitude)) await tiles.bring([[meant.latitude, meant.longitude]]).catch(() => {});
    if (isAsking !== asking) return;
    const missing = meant && (meant.isElsewhere || (tiles.isKnownAt(meant.latitude, meant.longitude) && tiles.at(meant.latitude, meant.longitude) < 0 && !answer.results.some((result) => result.label === meant.town))) ? meant : null;
    showFinderNote(answer.source === "unread" ? (answer.words ? "This link holds a name but no spot. Search for: " + answer.words : "This link does not say where it leads. Copy the address instead, or the coordinates.") : answer.source === "stations" ? (answer.results.length ? "The address search isn’t answering right now. These are stops from the timetable." : "The address search isn’t answering right now. Stops can still be found, or tap the map.")
      : missing ? missing.town + " (" + missing.country + ") can’t be chosen: this page has no timetables for that area." : answer.results.length ? "" : "Nothing found in the countries on this map.", true);
    if (pickFirst && answer.results.length) pick(answer.results[0]);
    pickFirst = false;
  }
  if (input.value.trim()) run();                                  // typed before this program was there
  input.addEventListener("focus", () => input.select()); input.addEventListener("pointerdown", () => { loadTrainStations().catch(() => { /* asked again by the search */ }); });          // the next search replaces the last one; the train stations are there when the address search is slow
  input.addEventListener("input", () => { clearTimeout(typingTimer); pauseResultTimes(); pickFirst = false; typingTimer = setTimeout(run, settings.searchTypingPauseMilliseconds); });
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
// The buttons stay and only change their look: a new one under a finger that is already down would swallow the tap.
function renderSwitch(container, options, current, choose) {
  const labels = options.map((option) => option.key + " " + option.label).join("\n");
  if (container.dataset.labels !== labels || container.childElementCount !== options.length) {
    container.textContent = ""; container.dataset.labels = labels;
    for (const option of options) { const button = document.createElement("button"); button.type = "button"; button.textContent = option.label; button.dataset.value = option.key; container.append(button); }
  }
  options.forEach((option, index) => {
    const button = container.children[index];
    button.className = option.key === current ? "on" : ""; button.setAttribute("aria-pressed", String(option.key === current)); button.onclick = () => { choose(option.key); focusAgain(container, `[data-value="${option.key}"]`); };
  });
}
function renderSwitches() {
  renderSwitch(element("directionSwitch"), DIRECTIONS, state.direction, (key) => { state.direction = key; switchesChanged(); });
  const isNowOffered = trialChoice("now") === "on";
  if (!isNowOffered && nowPart()) { endNow(); renderDayparts(); }
  renderSwitch(element("kindOfDaySwitch"), isNowOffered ? [{ key: "now", label: "Now" }, ...KINDS_OF_DAY] : KINDS_OF_DAY, nowPart() ? "now" : state.kindOfDay, (key) => {
    if (key === "now") startNow(); else { endNow(); delete setAside.kindOfDay; state.kindOfDay = key; }
    renderDayparts(); switchesChanged();
  });
  let note = document.getElementById("nowNote");
  if (!note) { note = document.createElement("div"); note.id = "nowNote"; note.className = "note"; element("kindOfDaySwitch").after(note); }
  note.hidden = !nowPart();
  note.textContent = nowPart() ? "Trips that set out between " + nowPart().hours[0] + ":00 and " + (nowPart().hours[0] + 1) + ":00 on an ordinary day (" + kindLabel(state.kindOfDay) + "). Delays, closures and holidays are not in it." : "";
  renderSwitch(element("ticketSwitch"), TICKET_MODES, state.ticketMode, (key) => { delete setAside.ticketMode; state.ticketMode = key; switchesChanged(); });
  renderTicketSwitch();
  const across = element("acrossSwitch");
  across.hidden = !placeTimesReady() && !(acrossPlaces !== "average" && isSeveralOn(countedJobs.length));
  if (!across.hidden) renderSwitch(across, acrossChoices(), acrossChoices().some(({ key }) => key === acrossPlaces) ? acrossPlaces : "average", (key) => { acrossPlaces = key; persist(); if (here && fairnessShown()) { here = null; mapView.setHere(null); } showValues(); renderSwitches(); });
  const views = element("windowSwitch"); views.hidden = !regionMap || !windowOffered() || fairnessShown() === "fairness";
  if (!views.hidden) renderSwitch(views, WINDOW_CHOICES, windowChosen ? "window" : "times", (key) => { windowChosen = key === "window"; showValues(); renderSwitches(); });
  renderFilter();
}
// Trial "spread": the filter runs by itself from the shortest time to where it was. Nothing is stored while it runs; touching the
// slider or pressing again ends it, and so does any change of the values shown. The clock runs evenly, up to the time that covers
// 95% of the regions in view; the slowest places then come at once.
let playing = null;
const PLAY_MILLISECONDS = 6000;
function stopPlaying() { if (!playing) return; const { before } = playing; cancelAnimationFrame(playing.frame); playing = null; state.filterMinutes = before; renderFilter(); showValues(true); drawHexagons(true); }
function playSpread() {
  if (playing) { stopPlaying(); return; }
  const choices = filterChoices(), before = state.filterMinutes, last = filterInForce() ? choices.indexOf(filterInForce()) : choices.length - 1;
  if (last < 1) return;
  const until = Math.min(choices[last], Math.max(choices[1], regionMap.timeForShare(0.95))), start = performance.now(), run = playing = { before, frame: 0, shown: -1, pictures: 0 };
  const next = () => {
    if (playing !== run) return;
    const share = (performance.now() - start) / PLAY_MILLISECONDS, found = choices.findIndex((choice) => choice >= share * until), at = share >= 1 || found < 0 ? last : found;
    if (at >= last || regionMap.range().largest === 0 || !hasValues()) { stopPlaying(); return; }
    if (at !== run.shown) { run.shown = at; run.pictures++; state.filterMinutes = choices[at]; showFilter(); }
    run.frame = requestAnimationFrame(next);
  };
  renderFilter(); next();
}
// The map and the legend with another filter time, nothing else changed.
function showFilter() {
  choicesHeld = filterChoices();
  try { renderFilter(); showValues(true); if (!canSortByStops() || !regionMap.repaintAtStops({ colours: SHOWN_COLOURS, waitingNumber: NOT_YET_NUMBER }, filterStops())) drawHexagons(true); } finally { choicesHeld = null; }
}
const canSortByStops = () => fairnessShown() !== "fairness" && !isComparing() && !showsWindow();       // their colours do not follow the time alone
function renderPlay() {
  let button = element("playSpread"); const row = element("filterSlider").closest(".filterRow");
  if (!button) { button = document.createElement("button"); button.type = "button"; button.id = "playSpread"; button.onclick = (event) => { event.preventDefault(); playSpread(); }; row.insertBefore(button, element("filterValue")); }
  button.hidden = trial.choices.spread !== "on" || filterChoices().length < 2;
  button.textContent = playing ? "■" : "▶"; button.setAttribute("aria-label", playing ? "Stop" : "Play: how far you get as time passes"); button.title = button.getAttribute("aria-label");
}
// The filter slider: one position per time that changes something, the last one lets everything pass. Its track shows
// the colours of the steps that pass at each position.
// Beside "Show tiles": the time chosen, and when hardly any tile of the view is within it, that and the way out. Always one line, so that the legend never jumps.
function renderFilterValue() {
  const choices = filterChoices(), within = filterInForce(), share = within && !playing && fairnessShown() !== "fairness" ? regionMap.shareWithin(mapView.box(0), within) : null;
  if (share !== null && share < settings.hardlyAnyTiles) { element("filterValue").textContent = timeText(within) + ": " + (share ? "hardly any" : "none here") + ", move right"; return; }
  element("filterValue").textContent = choices.length < 2 ? "" : fairnessShown() === "fairness" ? (within ? "on average within " + timeText(within) : "all") : within ? "within " + timeText(within) : regionMap && regionMap.range().hasGaps ? "all" : "all (up to " + timeText(choices[choices.length - 1]) + ")";
}
function renderFilter() {
  renderScaleButton();
  showSightsSoon();
  renderBetweenButton(); renderTownListRow(); renderOpenUpRow();
  renderPictureButton();
  const slider = element("filterSlider"), choices = filterChoices(), within = filterInForce();
  slider.disabled = choices.length < 2;
  // On a phone the row is hidden without places. While a new result is awaited it stays, grey, so that the legend does not shrink and grow again.
  slider.closest(".filterRow").classList.toggle("isEmpty", slider.disabled && (heldBack || !wantedJobs().length));
  // Its knob waits where it was.
  if (!slider.disabled || !wantedJobs().length) {
    slider.dataset.set = "";   // before that it has no knob: in the middle it would look like a filter
    slider.min = "0"; slider.max = String(Math.max(1, choices.length - 1)); slider.step = "1";
    slider.value = String(choices.length < 2 || !within ? slider.max : choices.indexOf(within));
  }
  const colourOfEnd = (end) => { const step = FIELD_ENDS.findIndex((fieldEnd) => fieldEnd >= end); return ALL_COLOURS[step < 0 ? FIELD_ENDS.length : step]; };   // beyond the last border: the last step
  const runs = [];                                                                   // neighbouring stops of one colour form one stretch of the track
  choices.forEach((end, number) => { const colour = colourOfEnd(end), last = runs[runs.length - 1]; if (last && last.colour === colour) last.to = number + 1; else runs.push({ colour, from: number, to: number + 1 }); });
  slider.style.setProperty("--track", choices.length < 2 ? settings.notCalculatedYetColour : "linear-gradient(to right, " + runs.map((run) => run.colour + " " + (100 * run.from / choices.length).toFixed(2) + "% " + (100 * run.to / choices.length).toFixed(2) + "%").join(", ") + ")");
  if (fairnessShown() === "fairness" && choices.length > 1) slider.style.setProperty("--track", "#8f8e88");       // travel-time colours below the scale of fairness would be taken for its own
  renderFilterValue();
  renderPlay();
  if (regionMap && !playing) renderStatus();
  slider.oninput = () => { if (playing) { cancelAnimationFrame(playing.frame); playing = null; } const chosen = filterChoices()[Number(slider.value)]; state.filterMinutes = Number(slider.value) >= Number(slider.max) ? 0 : chosen; setLineBefore([], ""); persist(); showFilter(); };
}
// Trial "picture": a button under "Show". Only a finished map becomes a picture, so that none goes round with half of its colours.
function renderPictureButton() {
  let row = element("pictureRow");
  if (!row) {
    row = document.createElement("div"); row.id = "pictureRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="pictureButton" class="quiet">Save as picture</button> <span class="note" id="pictureWords"></span> <div id="pictureNote" class="note" role="status"></div>';
    element("showSection").append(row); element("pictureButton").onclick = savePicture;
  }
  // With one place the middle of the green gives it away; with more only the plates do, about 2 km wide.
  element("pictureWords").textContent = state.places.length === 1 || placeAlone() ? "The picture shows where your place is, almost to the street. To hide your home, start from a station nearby." : "with the names of your places, for an address only the town, and roughly where they are";
  row.hidden = trial.choices.picture !== "on" || !state.places.length;
}
// A picture that was passed on cannot be taken back: no house numbers and no coordinates in it, and no exact spot (plates stand in the middle of a
// field of about 2 km, the traced tile is left out, and close in no picture is made while a place is in view).
const nameToShare = (name) => { const short = name.replace(/^\d+\s?[a-z]?,?\s+(?=\D)/i, "").replace(/(\p{L}[^,]*?)\s+\d+\s?[a-z]?(\s?[-\u2013\/+]\s?\d+\s?[a-z]?)*(?=\s*(,|$))/giu, "$1").trim(); return !short || /\u00b0/.test(short) ? "a chosen point" : short; };
// For an address or a street its town stands there; for two in the same town the district goes with it. A name the visitor has typed stays.
// Needs the towns where a spot was tapped (townsToShare); without them such a spot stays "a chosen point".
// "My location" says nothing to others, and tells them where the visitor was: treated like a tapped spot.
const isSpot = (place) => Boolean(place.near && place.near.isTapped) || [place.name, place.apart && place.apart.name].includes("My location");
const townsToShare = async (places) => { if (!towns && places.some(isSpot)) { loadTowns(); await townsLoading; } };
// The list knows the middle of a town, not its edge: within 3 km (large cities: 5 km) a spot counts as in it.
function nearestTownTo(tile) {
  if (!towns) return "a chosen point";
  const [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7), narrower = Math.cos(latitude * Math.PI / 180); let best = { distance: Infinity };
  towns.forEach((list, isTown) => list.forEach((one) => { const distance = Math.hypot((latitude - one.latitude) * 111.2, (longitude - one.longitude) * 111.2 * narrower); if (distance < best.distance) best = { distance, name: one.name, reach: isTown ? 3 : 5 }; }));
  return best.distance > 100 ? "a chosen point" : (best.distance < best.reach ? "" : "near ") + best.name;
}
// In a title, two of the same name carry the numbers of their markers.
const namesForTitle = (names) => names.map((name, number) => (names.indexOf(name) !== names.lastIndexOf(name) ? name + " (" + (number + 1) + ")" : name));
// Without house numbers two found stations or towns can have one name: then both say where they are, "Neustadt (Thuringia)".
function namesToShare(places) {
  const asFound = ({ name, apart }) => (apart && apart.name && name === toldApart({ name: apart.name, apart }).slice(0, 80) ? apart.name : name);
  const names = places.map((place) => {
    if (isSpot(place)) return nearestTownTo(place.tile);
    if (!place.near) return place.name ? nameToShare(asFound(place)) : "Place " + (state.places.indexOf(place) + 1);
    const { town, district } = place.near, isShared = places.some((other) => other !== place && other.near && other.near.town === town && other.near.district !== district);
    return isShared && district ? district + " (" + town + ")" : town;
  });
  return names.map((name, number) => {
    const { town, region, near } = places[number].apart || {}, where = town || region || (near && "near " + near);
    return !places[number].near && where && name !== "a chosen point" && names.indexOf(name) !== names.lastIndexOf(name) && !name.includes(where) ? name + " (" + where + ")" : name;
  });
}
const spotToShare = (tile) => { const [latitude, longitude] = tiles.point(tile).map((degrees) => degrees / 1e7); return { latitude: (Math.floor(latitude / 0.02) + 0.5) * 0.02, longitude: (Math.floor(longitude / 0.03) + 0.5) * 0.03 }; };
const PICTURE_ZOOM = 10.5;
async function savePicture() {
  const note = element("pictureNote"), button = element("pictureButton"); note.textContent = "";
  if (!hasValues() || !regionMap.state.isDone || countedJobs.length < wantedJobs().length) { note.textContent = "Still calculating. Try again when the map is finished."; return; }
  if (isComparing()) { note.textContent = "End the comparison first."; return; }
  if (fairnessShown()) { note.textContent = "Choose “On average” or “Longest trip” first: the picture has no words for fairness yet."; return; }
  const { map } = mapView, view = map.getBounds();
  if (map.getZoom() > PICTURE_ZOOM && state.places.some((place) => { const [latitude, longitude] = tiles.point(place.tile); return view.contains([longitude / 1e7, latitude / 1e7]); })) { note.textContent = "Zoom out a little first: this close, the picture would show where your place is."; return; }
  button.disabled = true;
  try {
    const { makePicture, handOver } = await import(new URL("picture.js", import.meta.url).href), shown = placeAlone() ? [placeAlone()] : [...state.places]; await townsToShare(shown);
    const names = namesToShare(shown), inTitle = namesForTitle(names), last = inTitle[names.length - 1];
    const who = names.length === 1 ? last : names.length <= 4 ? inTitle.slice(0, -1).join(", ") + " and " + last : names.length + " places";
    const title = (longestShown() ? "Longest trip " : "How long ") + (state.direction === "to" ? "to " : "from ") + who, day = KINDS_OF_DAY.find((kind) => kind.key === state.kindOfDay).label;
    const hours = state.activeDaypart < 0 ? (hoursAreOwn() ? "average over " + (hoursInWords() || "hours chosen for this picture") : nightIsApart() ? "average over the day, except nights" : "average over all hours") : "average: " + state.dayparts[state.activeDaypart].name + (hoursAreOwn() ? ", " + (hoursInWords() || "with hours chosen for this picture") : "");
    const lines = ["By public transport, door to door, with walking and waiting. " + day + ", " + hours + "."];
    if (names.length > 1 && !longestShown()) lines.push(new Set(shown.map((place) => place.weight)).size > 1 ? "Each colour: the average of these trips, some count more." : "Each colour: the average of these " + names.length + " trips.");
    if (longestShown()) lines.push("Each tile shows the time of whoever travels longest.");
    if (filterInForce()) lines.push("Only tiles within " + timeText(filterInForce()) + ".");
    if (lineBeforeText && lineBeforeText !== BEFORE_TOO_SMALL) lines.push(lineBeforeText + ".");
    const best = bestTime(), shortest = names.length > 1 ? Math.round(best / 15) * 15 : Math.round(best), ranges = showsWindow() ? [{ label: longestShown() ? "From the best place in this area (left) to worse ones (right)" : "From the shortest time in this area (left) to longer ones (right)", colours: WINDOW_COLOURS, widths: WINDOW_COLOURS.map((colour, number) => windowWidth(number)), opacity: settings.hexagonOpacity, times: WINDOW_LABELS.map((above) => ({ at: above / WINDOW_SPAN, text: minutesText(shortest + above) })) }] : [...COLOUR_RANGES, { label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }], made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const blob = await makePicture({ map: mapView.map, places: shown.map((place, number) => ({ ...spotToShare(place.tile), name: names[number] })), title, lines, ranges,
      tileStrength: settings.hexagonOpacity,
      credits: ["Make a map like this for your own " + (names.length > 1 ? "places" : "place") + ": " + (location.host + location.pathname).replace(/\/(index\.html)?$/, ""), "Estimates from published timetables; made on " + made, "Map © OpenStreetMap contributors, OpenFreeMap © OpenMapTiles", sourcesText()] });
    await handOver(blob, "travel-times.png");
  } catch (error) { note.textContent = "That did not work here. A screenshot does it too."; } finally { button.disabled = false; }
}
// A trial whose button needs a certain number of places says so instead of staying away.
function sayLacking(row, key, button, note) {
  const lacking = lackingFor(key, state.places.filter((place) => place.weight > 0).length, !isWide()); row.hidden = trialChoice(key) !== "on"; element(button).disabled = Boolean(lacking);
  if (lacking || row.dataset.lacking) { element(note).textContent = lacking; row.dataset.lacking = lacking; }
}
// Trial "between": all known towns by their time to each of two places (two_axes.js).
function renderBetweenButton() {
  let row = element("betweenRow");
  if (!row) {
    row = document.createElement("div"); row.id = "betweenRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="betweenButton" class="quiet">Towns between your two places</button> <div id="betweenNote" class="note" role="status"></div>';
    element("showSection").append(row); element("betweenButton").onclick = openBetween;
  }
  sayLacking(row, "between", "betweenButton", "betweenNote");
}
async function openBetween() {
  const note = element("betweenNote"); note.textContent = "";
  if (!hasValues() || isComparing() || countedJobs.length !== 2) { note.textContent = isComparing() ? "End the comparison first." : "Still calculating. Try again when the map has colours."; return; }
  const jobs = countedJobs.slice(), tileOf = (north, east) => { const tile = tiles.at(north, east); return tile === undefined || tile === null || tile < 0 ? -1 : tile; };
  regionMap.keepTimes(true);
  try {
    const { showTwoAxes } = await import("./two_axes.js");
    await showTwoAxes({ map: mapView.map, places: jobs.map((job) => { const [latitude, longitude] = tiles.point(job.tile).map((degrees) => degrees / 1e7); return { latitude, longitude }; }), names: jobs.map((job) => job.name), words: state.direction === "to" ? "to" : "from", timeText, onClose: () => regionMap.keepTimes(showsFront()), isReady: () => hasValues() && regionMap.state.isDone && placeTimesReady(),
      timesAt: (north, east) => { const tile = tileOf(north, east); if (tile < 0) return null; const average = valueAt(tile, true); if (average === null || average !== average) return average === null ? undefined : null; const times = jobs.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount(), true)); return times.every((time) => time === time) ? times : undefined; },
      colourAt: (north, east) => SHOWN_COLOURS[colourNumbersOf([valueAt(tileOf(north, east), true)])[0]],
      choose: (town) => selectPoint(town.latitude, town.longitude, town.name, true),
      loadTowns: largerTowns });
  } catch (error) { console.error(error); regionMap.keepTimes(showsFront()); note.textContent = "That did not work here."; }
}
// Trial "townlist": the names of the towns within the time of "Show tiles", in the part of the map that is in view (townlist.js). It follows the map, the day and the limit.
let townList = null;                                 // { towns, module } once the button was pressed for the first time
let townListTimer = 0, showsTownList = false;         // it stays wanted while there is no limit for a moment: the slider at its end, a new calculation
const townListSoon = () => { if (!townListTimer) townListTimer = setTimeout(() => { townListTimer = 0; renderTownList(); }, 250); };
function renderTownListRow() {
  let row = element("townListRow"); const isOn = trialChoice("townlist") === "on"; if (!row && !isOn) return;
  if (!row) {
    row = document.createElement("div"); row.id = "townListRow"; row.innerHTML = '<button type="button" id="townListButton" class="quiet" aria-expanded="false" aria-controls="townListBox"></button><div id="townListHint" class="note">For a list of town names, first set “Show tiles” to a time.</div><div id="townListBox" hidden><div id="townListNote" class="note" role="status"></div><textarea id="townListText" rows="8" readonly aria-label="Names of the towns"></textarea><button type="button" id="townListCopy" class="primary">Copy the names</button></div>';
    element("showSection").append(row); element("townListButton").onclick = openTownList; element("townListCopy").onclick = copyTownList; mapView.map.on("moveend", () => { if (!element("townListBox").hidden) townListSoon(); });
  }
  const within = filterInForce(); row.hidden = !isOn || !hasValues() || isComparing() || showsWindow(); if (playing) return;
  element("townListButton").hidden = !within; element("townListHint").hidden = Boolean(within); element("townListBox").hidden = !within || !showsTownList; if (!within) return;
  element("townListButton").textContent = "Names of the towns within " + timeText(within);
  if (!element("townListBox").hidden) townListSoon();
}
async function openTownList() {
  const box = element("townListBox"); showsTownList = !showsTownList; box.hidden = !showsTownList; element("townListButton").setAttribute("aria-expanded", String(showsTownList)); if (!showsTownList) return;
  try { if (!townList) { element("townListNote").textContent = "Loading the names…"; element("townListText").hidden = element("townListCopy").hidden = true; const [module, found] = await Promise.all([import("./townlist.js"), allTowns()]); townList = { module, towns: found }; } renderTownList(); }
  catch (error) { console.error(error); element("townListNote").textContent = "The names did not load. Close the list and open it again."; }
}
function renderTownList() {
  const box = element("townListBox"), within = filterInForce(); if (!townList || !box || box.hidden || !within || !hasValues()) return;
  const bounds = mapView.map.getBounds(), inView = townList.towns.filter((town) => bounds.contains([town.longitude, town.latitude]));
  const { names, missing } = townList.module.namesWithin(inView, within, (town) => { const tile = tiles.at(town.latitude, town.longitude); return tile >= 0 ? regionMap.wholeValueAt(tile, "whole") : tiles.isKnownAt(town.latitude, town.longitude) ? NaN : null; });
  const isWaiting = missing > 0 || !regionMap.state.isDone, text = names.join("\n"), field = element("townListText");
  element("townListNote").textContent = (isWaiting ? "Still calculating: the list is not complete yet. " : "") + (names.length ? "Towns from 5,000 people on the part of the map you see, and some smaller ones, by the alphabet. Move the map for others." + (mapView.map.getZoom() < 9 ? " Towns close to the limit can be missing or too many; zoom in for the exact list." : "") : isWaiting ? "" : "No town from 5,000 people within " + timeText(within) + " on the part of the map you see.");
  if (field.value !== text) { field.value = text; field.rows = Math.min(10, Math.max(2, names.length)); }
  field.hidden = element("townListCopy").hidden = !names.length;
}
async function copyTownList() {
  const field = element("townListText"), button = element("townListCopy");
  try { await navigator.clipboard.writeText(field.value); } catch (error) { field.focus(); field.select(); button.textContent = "Now copy the marked names"; return; }
  button.textContent = "Copied"; clearTimeout(copyTownList.timer); copyTownList.timer = setTimeout(() => { button.textContent = "Copy the names"; }, 2500);
}
// Trial "openup" (openup.js): how many residents are reached from the one place as time passes, beside what is usual for homes of its country. What is usual was counted for Mon–Thu from the home,
// with every ticket and the page's own hours; any other view shows the line alone. It follows the map and is counted only while it is open.
const EVERYWHERE = { south: 30, north: 75, west: -30, east: 45 };
let openUp = null, openUpNow = null, openUpTimer = 0, showsOpenUp = false, openUpMinutes = 120;      // openUp: the module, once the button was pressed for the first time
const openUpSoon = () => { if (!openUpTimer && showsOpenUp) openUpTimer = setTimeout(() => { openUpTimer = 0; renderOpenUp(); }, 400); };
function renderOpenUpRow() {
  let row = element("openUpRow"); const isOn = trialChoice("openup") === "on"; if (!row && !isOn) return;
  if (!row) {
    row = document.createElement("div"); row.id = "openUpRow"; row.innerHTML = '<button type="button" id="openUpButton" class="quiet" aria-expanded="false" aria-controls="openUpBox"></button><div id="openUpBox" hidden><div id="openUpText" role="status"></div><div id="openUpPicture"></div><input type="range" id="openUpSlider" min="30" max="360" step="15" aria-label="After how long"><div id="openUpNote" class="note"></div></div>';
    element("showSection").append(row); element("openUpButton").onclick = pressOpenUp; element("openUpSlider").oninput = () => { openUpMinutes = Number(element("openUpSlider").value); drawOpenUp(); };
    element("openUpPicture").onpointermove = element("openUpPicture").onpointerdown = (event) => { if (!openUp) return; const box = element("openUpPicture").getBoundingClientRect(), next = openUp.minutesAt((event.clientX - box.left) / box.width); if (next !== openUpMinutes) { openUpMinutes = next; drawOpenUp(); } };
  }
  const jobs = wantedJobs(); row.hidden = !isOn || jobs.length !== 1 || !hasValues() || isComparing() || showsWindow() || Boolean(fairnessShown()) || Boolean(playing); if (row.hidden) return;
  element("openUpButton").textContent = "How quickly " + shortNameOf(nameOfJob(jobs[0])) + " opens up"; openUpSoon();
}
async function pressOpenUp() {
  showsOpenUp = !showsOpenUp; element("openUpBox").hidden = !showsOpenUp; element("openUpButton").setAttribute("aria-expanded", String(showsOpenUp)); if (!showsOpenUp) return;
  try { openUp = openUp || await import("./openup.js"); renderOpenUp(); } catch (error) { console.error(error); element("openUpText").textContent = "That did not load. Close it and open it again."; }
}
function renderOpenUp() {
  const [job] = wantedJobs(); if (!openUp || !showsOpenUp || !job || element("openUpRow").hidden) return;
  const found = regionMap.residentsWithin(EVERYWHERE, openUp.CURVE), country = keyOfTile(job.tile); if (!found) return;
  const isUsual = state.direction === "from" && state.kindOfDay === "weekday" && state.ticketMode === "all" && state.activeDaypart < 0 && !hoursAreOwn();
  if (!found.isDone) setTimeout(openUpSoon, 600);       // the page tells of nothing it works out outside the view
  openUpNow = { ...found, country: isUsual ? country : "", name: shortNameOf(nameOfJob(job)), inCountry: country === HOME_KEY ? "Germany" : country ? countryNames([country]) : "", isUsual }; drawOpenUp();
}
function drawOpenUp() {
  const now = openUpNow; if (!now) return; const isWaiting = !now.isDone, hasRange = Boolean(now.country && openUp.usualReach(now.country, openUpMinutes));
  element("openUpPicture").hidden = element("openUpSlider").hidden = isWaiting; element("openUpSlider").value = openUpMinutes;
  if (isWaiting) { element("openUpText").textContent = "Still counting the residents: " + now.ready + " of " + now.regions + " areas…"; element("openUpNote").textContent = "The page works out the ground outside your view last. Zooming out speeds it up."; return; }
  const words = openUp.openUpWords(now.people, openUpMinutes, now.country, now.name, now.inCountry, state.direction === "from"); element("openUpText").textContent = words; element("openUpSlider").setAttribute("aria-valuetext", words);
  element("openUpPicture").innerHTML = openUp.openUpPicture(now.people, openUpMinutes, hasRange ? now.country : "");
  element("openUpNote").textContent = (hasRange ? "Blue: " + now.name + ". Grey: the middle half of two dozen homes drawn by lot in " + now.inCountry + (now.country === "france" ? ", without the city networks of Paris and Lyon" : "") + ". " : now.isUsual ? "" : "The usual range is known only for trips from a place, Mon–Thu, all hours, every ticket. ") + "Counted from one tile in seven, so it can be a fifth off. Each line is ten times the one below. Only the countries on this map count.";
}
// Trial "sights": World Heritage sites (Wikidata, CC0) as stars with the time the map has there, about as exact as the map at this zoom.
let sights = null, sightsLoading = null, sightsTimer = 0;
function starImage() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 32; const ink = canvas.getContext("2d"); ink.beginPath();
  for (let point = 0; point < 10; point++) { const turn = point * Math.PI / 5 - Math.PI / 2, far = point % 2 ? 6 : 13; ink.lineTo(16 + far * Math.cos(turn), 17 + far * Math.sin(turn)); }
  ink.closePath(); ink.lineJoin = "round"; ink.lineWidth = 5; ink.strokeStyle = "#fff"; ink.stroke(); ink.fillStyle = "#1a1a1a"; ink.fill(); return ink.getImageData(0, 0, 32, 32);
}
// Far out a tile stands for its neighbours: no single minutes.
const aboutText = (minutes) => "about " + timeText(minutes < 60 ? Math.max(5, Math.round(minutes / 5) * 5) : Math.round(minutes / 10) * 10);
const showSightsSoon = () => { if (!sightsTimer) sightsTimer = setTimeout(() => { sightsTimer = 0; showSights(); }, 250); };
function showSights() {
  const map = mapView && mapView.map; if (!map || !regionMap || !tiles) return;
  const isOn = trialChoice("sights") === "on"; if (!isOn && !map.getSource("sights")) return;
  if (isOn && !sights) { if (!sightsLoading) { sightsLoading = downloadJson("heritage.json").then((found) => { sights = found; map.on("moveend", showSightsSoon); showSights(); }).catch(() => { sightsLoading = null; }); } return; }
  if (!map.getSource("sights")) {
    const named = map.getStyle().layers.find((layer) => layer.type === "symbol" && layer.layout && Array.isArray(layer.layout["text-font"]) && typeof layer.layout["text-font"][0] === "string" && !/italic/i.test(layer.layout["text-font"][0])); if (!named) return;
    if (!map.hasImage("sight-star")) map.addImage("sight-star", starImage(), { pixelRatio: 2 });
    map.addSource("sights", { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Sights: Wikidata" });
    map.addLayer({ id: "sights", type: "symbol", source: "sights", layout: { "icon-image": "sight-star", "text-field": ["format", ["get", "name"], {}, "\n", {}, ["get", "time"], { "font-scale": 1.1 }], "text-font": named.layout["text-font"], "text-size": 12, "text-max-width": 9, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": 0.8, "symbol-sort-key": ["get", "order"], "text-padding": 6 }, paint: { "text-color": "#111", "text-halo-color": "#fff", "text-halo-width": 1.8 } });
  }
  const box = map.getBounds(), limit = filterInForce(), features = [];
  if (isOn && hasValues() && !isComparing()) sights.forEach(([name, latitude, longitude], order) => {
    if (!box.contains([longitude, latitude])) return;
    const tile = tiles.at(latitude, longitude), value = tile === null || tile === undefined || tile < 0 ? NaN : valueAt(tile, true); if (value === null || value !== value || (limit && value > limit)) return;
    features.push({ type: "Feature", geometry: { type: "Point", coordinates: [longitude, latitude] }, properties: { name, time: aboutText(value), order } });
  });
  map.getSource("sights").setData({ type: "FeatureCollection", features });
}
// Trial "scale": what each place reaches, side by side at the same scale (to_scale.js).
function renderScaleButton() {
  let row = element("scaleRow");
  if (!row) {
    row = document.createElement("div"); row.id = "scaleRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="scaleButton" class="quiet">Your places at the same scale</button> <div id="scaleNote" class="note" role="status"></div>';
    element("showSection").append(row); element("scaleButton").onclick = openScale;
  }
  sayLacking(row, "scale", "scaleButton", "scaleNote");
}
async function openScale() {
  const note = element("scaleNote"); note.textContent = "";
  if (!hasValues() || isComparing() || countedJobs.length < 2 || countedJobs.length !== wantedJobs().length) { note.textContent = isComparing() ? "End the comparison first." : "Still calculating. Try again when the map has colours."; return; }
  const inks = new Map(), colourOf = (value) => { const colour = SHOWN_COLOURS[colourNumbersOf([value])[0]]; if (!inks.has(colour)) inks.set(colour, colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\d+/g).map(Number)); return inks.get(colour); };
  regionMap.keepTimes(true);
  try {
    const { showToScale } = await import("./to_scale.js"), parts = partsThatCount();
    await showToScale({ map: mapView.map, words: state.direction, colourOf, isReady: () => hasValues() && regionMap.state.isDone, onClose: () => regionMap.keepTimes(showsFront()),
      places: countedJobs.map((job) => { const [latitude, longitude] = tiles.point(job.tile).map((degrees) => degrees / 1e7), key = keyOf(job); return { name: job.name, latitude, longitude,
        timeAt: (north, east) => { const tile = tiles.at(north, east); if (tile === null || tile === undefined || tile < 0) return NaN; const time = regionMap.timeAt(key, tile, parts, true); if (time === time) return time; return valueAt(tile, true) === null ? undefined : NaN; } }; }),
      loadTowns: largerTowns });
  } catch (error) { console.error(error); regionMap.keepTimes(showsFront()); note.textContent = "That did not work here."; }
}
function switchesChanged() { stopPlaying(); persist(); renderSwitches(); renderLists(); refreshAfterThisFrame(); }

function renderDayparts() {
  const bar = element("daypartBar"); bar.textContent = "";
  const chip = (label, index) => {
    const button = document.createElement("button"); button.type = "button"; button.className = "chip" + (index === state.activeDaypart ? " on" : ""); button.textContent = label; button.setAttribute("aria-pressed", String(index === state.activeDaypart));
    button.onclick = () => { if (nowPart() && !(state.dayparts[index] || {}).isNow) { endNow(true); renderSwitches(); } state.activeDaypart = index; persist(); renderDayparts(); refreshAfterThisFrame(); focusAgain(bar, ".on"); };
    bar.append(button);
  };
  chip("Overall", -1);
  state.dayparts.forEach((daypart, index) => chip(daypart.name, index));
  const add = document.createElement("button"); add.type = "button"; add.className = "chip"; add.textContent = "＋ new";
  add.onclick = () => { endNow(true); renderSwitches(); state.dayparts.push({ name: "Custom " + (state.dayparts.length + 1), hours: [9, 10, 11, 12, 13, 14, 15, 16], weight: 1 }); state.activeDaypart = state.dayparts.length - 1; persist(); renderDayparts(); refreshValues(); };
  bar.append(add);

  const editor = element("daypartEditor"), hint = element("overallHint");
  hint.innerHTML = "<b>Overall</b> combines the parts of the day by their weights" + (nightsApart().length ? "; the night has weight 0 and does not count" : "") + ". Choose a part to see it alone or to change its weight and hours.";
  editor.hidden = state.activeDaypart < 0 || Boolean(nowPart()); hint.hidden = state.activeDaypart >= 0;
  if (editor.hidden) return;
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
// A licence kept on this site lies beside the scripts (pack_trial.py), wherever index.html is.
const linkText = (source) => "<a href=\"" + escapeText(source.url) + "\" target=\"_blank\" rel=\"noopener\">" + escapeText(source.publisher) + "</a>, <a href=\"" + escapeText(new URL(source.licence_url, import.meta.url).href) + "\" target=\"_blank\" rel=\"noopener\">" + escapeText(source.licence) + "</a>";
// Additional sets: timetables of a country under a licence of their own (countries.js).
const setsOf = (key) => (countries ? countries.sets.map((set) => countryIndex.sets.find((described) => described.key === set.key)).filter((set) => set.country === key) : []);
// The sources of the additional sets of a country, each with its own licence, apart from the country's own.
const setCredits = (key) => setsOf(key).map((set) => " · " + escapeText(set.name) + " (additional set): timetable " + set.sources.map(linkText).join("; ") + ", walks to its stops " + linkText(set.walks_source)).join("");
// The credits: what holds for the whole map, then every country in use, Germany among them, in alphabetical order.
function allCredits() {
  const ofCountries = [["Germany", GERMAN_CREDITS], ...(countries ? countries.keys : []).map((key) => { const country = countryIndex.countries[key]; return [country.name.replace(/^the /, "The "), "timetable " + linkText(country.timetable) + ", residents " + linkText(country.residents_source) + setCredits(key)]; })];
  const sortName = ([name]) => name.replace(/^The /, "");
  ofCountries.sort((first, second) => sortName(first).localeCompare(sortName(second), "en"));
  return CREDITS + ofCountries.map(([name, text]) => "<br><b>" + escapeText(name) + "</b>: " + text).join("");
}
const aboutSets = (key) => setsOf(key).map((set) => "<b>" + escapeText(set.name) + "</b>: an additional set under a licence of its own. It is kept in files of its own and brought together with the timetable of " + escapeText(countryNames([key])) + " only in this browser. " +
  set.sources.map((source) => escapeText(source.notice) + " (" + linkText(source) + (source.updated ? ", updated " + escapeText(source.updated) : "") + ").").join(" ") + " Timetable of " + KINDS_OF_DAY.map((kind) => dateText(set.days[kind.key].date) + " (" + kind.label + ")").join(", ") + ". " + notesThatCount(set.notes).map(escapeText).join(" ") + "<br><br>").join("");
// Every country in use, Germany among them, in alphabetical order: its timetable days and what is special there.
function aboutCountries() {
  const dayText = (key, kind) => {
    const day = (key === HOME_KEY ? manifest : countryIndex.countries[key]).days[kind.key];
    return dateText(day.date) + (day.train_date && day.train_date !== day.date ? ", trains " + dateText(day.train_date) : "") + (day.fill_date ? ", routes without a trip that day " + dateText(day.fill_date) : "");
  };
  const notesOf = (key) => (key === HOME_KEY ? (manifest.days.weekday.train_date ? ["Trains and other transport come from different days, so that neither large closures of the railway nor school holidays distort the map."] : []).concat("Version of the timetable: " + manifest.feed.version + ".") : notesThatCount(countryIndex.countries[key].notes)).map(escapeText).join(" ");
  const keys = [HOME_KEY, ...(countries ? countries.keys : [])].sort((one, other) => nameWithCapital(one).replace(/^The /, "").localeCompare(nameWithCapital(other).replace(/^The /, ""), "en"));
  return "<b>Timetable days</b><br>" + keys.map((key) => "<b>" + escapeText(nameWithCapital(key)) + "</b>: " + KINDS_OF_DAY.map((kind) => dayText(key, kind)).join("; ") + ". " + notesOf(key)).join("<br>") + "<br><br>" + keys.map(aboutSets).join("") +
    "<b>School holidays are not covered</b> by any kind of day. Delays, disruptions and on-demand booking rules are not either." +
    (countries ? " Residents are a census count in Germany and an estimate elsewhere.<br><br>Across a border, stops that both timetables know are treated as one and trips they both hold as one trip. Where two timetables do not fit together with certainty, the change is left out, so a time can be too long but not too short for that reason." : "") + "<br><br>";
}
function renderAbout() {
  element("aboutText").innerHTML = "<b>" + PAGE_TITLE + "</b> shows travel times by public transport and on foot, door to door, between your places and every tile of the map (" + tiles.count.toLocaleString("en") + " hexagons: about 0.1 km² where people live, 0.7 km² elsewhere). " +
    "Each value is the average over the departures within an hour, waiting included; walking is at " + manifest.walking.kilometres_per_hour + " km/h on real paths. A change takes at least 3 minutes between buses or trams and 5 between trains, and up to 10 between trains at the largest stations; where a country publishes its own change times, those count.<br><br>" +
    aboutCountries() +
    (TICKET_MODES.length < 2 ? "" : "<b>D-Ticket only</b>" + (isTicketFreeAbroad() ? ": in Germany only what the Deutschlandticket covers; abroad all public transport. Left out in Germany are long-distance" : " leaves out every trip the Deutschlandticket does not cover: long-distance") + " trains (such as ICE, IC, EC, RJ, night trains, TGV, FlixTrain) and long-distance coaches (" +
    manifest.days.weekday.trips_not_covered_by_deutschlandticket.toLocaleString("en") + " of " + manifest.days.weekday.trips.toLocaleString("en") + " trips on Mon–Thu). The feed has no fares, so trips are sorted by operator and train category; single exceptions are possible, " +
    "for example a tourist railway" + (isTicketFreeAbroad() ? " or a ferry" : ", a ferry or a stretch abroad that the ticket does not cover") + ".<br><br>") +
    "Everything is calculated on this device. Your places and lists are kept in this browser only and are never sent anywhere; so are the results of the calculations, which are kept in this browser's storage so that the next visit starts faster (the Calculations section says how much and can delete them). The address search sends what you type and the rough centre of the map (to about one kilometre) to the search service; the background map is loaded from the map service.";
  element("creditsText").innerHTML = "<b>Credits.</b> Background map: OpenFreeMap © OpenMapTiles, data from OpenStreetMap · Libraries: MapLibre GL JS (BSD 3-Clause), h3-js (Apache 2.0) · Towns, their size and their names in other languages: GeoNames (CC BY 4.0), a selection · " + allCredits();
}

function showStartNote(text, isFailure) {
  const note = element("startNote");
  note.textContent = text; note.hidden = !text; note.classList.toggle("failure", Boolean(isFailure));
}
const failureText = (error) => String((error && error.message) || error), isDownloadFailure = (error) => failureText(error).includes(DOWNLOAD_FAILED);
// What a visitor reads; the technical text is in the browser's console.
const plainFailure = (error) => (siteHasChanged ? "This map has been updated. Reload the page." : navigator.onLine === false ? "There is no connection at the moment." : !isDownloadFailure(error) ? "Something went wrong." : "Some data could not be loaded.");
// A page that was open while the site was updated asks for files that are gone. After a failure that is not the connection's, the lists
// of the site are read again: when they name other files than this page knows, only loading the page afresh helps.
let siteHasChanged = false, failureLookedInto = "", regionsInUse = null;
async function hasSiteChanged() {
  const { search } = new URL(import.meta.url);                       // ?v=...: the mark package_site.py gives the program files
  if (search && !new TextDecoder().decode((await download(location.pathname, { fetchOptions: { cache: "no-cache" } })).buffer).includes("main.js" + search)) return true;
  if (regionMap) {
    const index = await downloadJson(regionMap.folder + "index.json").catch((error) => { if (/status 404/.test(error.message)) return null; throw error; });
    if (!index || index.mark !== regionMap.index.mark) return true;
  }
  if (!countries) return false;
  const newManifest = await loadManifest(), newIndex = await loadCountryIndex(newManifest, true); if (!newIndex) return false;
  const newCountries = describeCountries(newIndex, Object.keys(newIndex.countries), newManifest, true);
  if (timetableMark(newCountries, newManifest) !== timetableMark(countries, manifest)) return true;
  if (countries.sets.some((set) => JSON.stringify(set) !== JSON.stringify(newCountries.sets.find((one) => one.key === set.key)))) return true;
  return Boolean(regionsInUse) && !regionsInUse.version.startsWith((await downloadJson("regions.json")).version);
}
function lookIntoFailure(error) {
  const text = failureText(error); if (siteHasChanged || text === failureLookedInto || isDownloadFailure(error) && !/status 4/.test(text)) return;
  failureLookedInto = text;
  hasSiteChanged().then((hasChanged) => { if (!hasChanged) return; siteHasChanged = true; if (regionMap && regionMap.state.failure) { renderStartNote(); renderCalculations(); } else if (!searchIsReady) showFailure(error); }).catch(() => { failureLookedInto = ""; });
}
// Says what stopped the page and offers to start again. Files that have arrived are kept, so only the missing ones are fetched then.
function showFailure(error) {
  showStartNote(plainFailure(error), true);
  addTryAgain(); lookIntoFailure(error);
}
// While everything only trickles in, the page says so and goes on loading.
let pageTrickles = false;
let startedAgain = null;                         // when the page has just started again without a set: { keys, view }
let startingAgain = null;                        // the attempt to do so, once in the life of the page
function renderStartNote() {
  const failed = regionMap && regionMap.state.failure ? setsInFailure(countryIndex, regionMap.state.failure) : [];
  if (failed.length && !startingAgain) { persist(); const { lng, lat } = mapView.map.getCenter(); startingAgain = startWithoutSets(countryIndex, failed, { center: [lng, lat], zoom: mapView.map.getZoom() }).then((isStarting) => { if (!isStarting) { startingAgain = "not possible"; renderStartNote(); } }); }
  if (failed.length && startingAgain !== "not possible") return;
  if (regionMap && regionMap.state.failure) { askWhetherConnected(); showFailure(regionMap.state.failure); const again = tryAgainButton(); again.id = "tryAgain"; again.className = ""; document.getElementById("tryAgain").replaceWith(again); return; }
  const isSlow = pageTrickles || Boolean(regionMap && regionMap.state.isTrickling);
  // An additional set whose files are missing: the page goes on without it, but not without a word.
  const missing = countryIndex ? countryIndex.sets.filter((set) => countryIndex.setsLeftOut.has(set.key)) : [];
  showStartNote(isSlow ? "The connection is very slow at the moment. The page goes on loading." : missing.length ? "The timetables of " + missing.map((set) => set.name).join(" and ") + " could not be loaded, so trips with them are missing and times there can be too long." : "");
  if (isSlow || missing.length) addTryAgain();
}
function addTryAgain() {
  const button = document.createElement("button");
  button.type = "button"; button.id = "tryAgain"; button.textContent = siteHasChanged ? "Reload" : "Try again"; button.onclick = () => { button.disabled = true; globalThis.travelTimesAnew(); };
  element("startNote").append(" ", button);
}
// After a calculation that failed the page itself is whole: only what is missing is asked for again. When that fails too, the page is loaded afresh.
let triedAgain = false;
function goOnAfterFailure() { refreshValues(); renderStartNote(); renderCalculations(); }
// The connection is back, or the visitor has come back to the page: it goes on by itself, as with the button.
function goOnWhenConnected() { if (navigator.onLine !== false && !siteHasChanged && regionMap && regionMap.state.failure) goOnAfterFailure(); }
window.addEventListener("online", goOnWhenConnected);
document.addEventListener("visibilitychange", () => { if (!document.hidden) goOnWhenConnected(); });
// In a tunnel many phones still say "connected", and no sign comes at its end. So while something is missing the page asks now and then, unseen, whether the
// site answers, and goes on when it does: at most five times by itself, with longer and longer pauses, in case it is not the connection.
let askingTimer = 0, askingPause = 0, wentOn = 0;
function askWhetherConnected() {
  if (askingTimer) return;
  askingPause = Math.min(60000, askingPause ? askingPause * 1.5 : 5000);
  askingTimer = setTimeout(async () => {
    const isStopped = () => regionMap && regionMap.state.failure && !siteHasChanged;
    let answers = false; if (isStopped() && !document.hidden && navigator.onLine !== false) answers = await fetch(new URL("manifest.json", import.meta.url), { method: "HEAD", cache: "no-store" }).then((response) => response.ok, () => false);
    askingTimer = 0;
    if (!isStopped()) { askingPause = 0; if (regionMap && regionMap.state.isDone) wentOn = 0; return; }
    if (answers && wentOn >= 5) return;
    if (answers) { wentOn++; goOnAfterFailure(); }
    askWhetherConnected();
  }, askingPause);
}
function tryAgainButton() {
  const button = document.createElement("button");
  button.type = "button"; button.className = "quiet"; button.textContent = siteHasChanged ? "Reload" : "Try again"; button.onclick = () => { if (triedAgain || siteHasChanged) { button.disabled = true; globalThis.travelTimesAnew(); return; } triedAgain = true; goOnAfterFailure(); };
  return button;
}

// ---------------------------------------------------------------------------------------------------------------------
// Start

const NO_BACKGROUND = "The background map is not answering. Everything else works; search for a place to find your way.";
async function start() {
  globalThis.travelTimesRuns = true;                 // the loader in index.html looks for it: this file is there to its end
  readTrials(); startedAgain = takeStartWithout();
  // The sizes in the settings are those of the tiles outside towns; the small ones are smaller by the square root of 7.
  settings.tileInnerRadiusMetres /= Math.sqrt(7); settings.tileOuterRadiusMetres /= Math.sqrt(7);
  element("panelHeader").onclick = () => { const collapsed = element("panel").classList.toggle("collapsed"); element("panelHeader").setAttribute("aria-expanded", String(!collapsed)); };
  element("compareButton").onclick = () => { compareWith(state.selection); const end = document.getElementById("compareEnd"); if (end) end.focus({ preventScroll: true }); };
  element("selectionClose").onclick = () => { if (state.selection && spot && tiles.at(spot[0], spot[1]) === state.selection.tile) { spot = null; mapView.setHere(here); } state.selection = null; renderSelection(); };
  element("spotButton").onclick = shareSpot;
  element("selectionValues").addEventListener("click", (event) => { if (event.target.closest("#spentButton") && state.selection && isCalculated()) findSpent(state.selection.tile); if (event.target.closest("#withoutStop")) stopWithout(); if (event.target.closest("#withoutButton") && state.selection && isCalculated()) findWithout(state.selection.tile); });
  element("moreButton").onclick = () => { showsMore = !showsMore; renderSelection(); };
  element("markButton").onclick = toggleMark;
  element("textButton").onclick = () => { element("textBox").hidden = !element("textBox").hidden; textFor = ""; renderText(); }; element("textCopy").onclick = copyText;
  // With the keyboard (detail 0) the next step after adding a place is the next search.
  element("addPlaceButton").onclick = (event) => { addSelectionAsPlace(); if (!event.detail) element("searchInput").focus(); };
  element("creditsButton").onclick = showSources; loadSourceOutlines().then(renderSources).catch(() => { /* the button to all sources stays */ }); addEventListener("resize", renderSources);
  setUpSearch();
  renderStatus();

  mapView = createMapView("map", {
    onSelect: (latitude, longitude, byRestingFinger) => { if (tiles && !comesCloser(latitude, longitude)) selectTapped(...(byRestingFinger ? landUnderFinger(latitude, longitude) : [latitude, longitude])); },
    onPoint: (latitude, longitude, x, y) => { if (tiles) showTooltip(latitude, longitude, x, y); },
    onPointLeft: () => { element("tooltip").hidden = true; markLegend(state.selection ? state.selection.tile : -1); mapView.revealMarkers(0, 0, -1, true); },
    onMoved: () => { if (regionMap) { regionMap.moved(); drawHexagons(false); renderSummits(); renderAreaButtons(); renderFilterValue(); renderStatus(); renderSources(); } },
    onHeading: (view) => { if (regionMap) regionMap.headsFor(view); },
    onMoving: () => { if (regionMap) { regionMap.moving(); drawWhileMoving(); } },
    onBackground: (isAvailable) => { if (!isAvailable) showFinderNote(NO_BACKGROUND, true); else if (element("finderNote").textContent === NO_BACKGROUND) showFinderNote(""); },
  });
  // Trial "slide" (slide.js). Zoomed in, the tile that is read is outlined, because the finger covers it. "buzz": the phone ticks when the finger comes into another of the five colours.
  let readTile = -1, readRange = null;
  followRestingFinger(element("map"), { isWanted: () => tiles && trial.choices.slide !== "off",
    onPoint: (x, y) => {
      const { lat, lng } = mapView.map.unproject([x, y]), tile = tiles.at(lat, lng); showTooltip(lat, lng, x, y, true);
      if (tile === readTile) return;
      readTile = tile; if (mapView.map.getZoom() >= settings.tileLines.fromZoom) mapView.setSelection(tile < 0 ? null : tiles.outline(tile));   // farther out a tile is a dot, and every outline paints the map anew
      const value = tile < 0 ? null : valueAt(tile, true); if (value === null) return;
      const range = value === value ? rangeOf(value).name : "none";
      if (readRange && range !== readRange && trial.choices.slide === "buzz" && navigator.vibrate) navigator.vibrate(12);
      readRange = range;
    },
    onEnd: () => { readTile = -1; readRange = null; element("tooltip").hidden = true; mapView.revealMarkers(0, 0, -1, true); mapView.setSelection(state.selection ? tiles.outline(state.selection.tile) : null); } });
  renderTrials(); placePanelParts(); narrowScreen.addEventListener("change", placePanelParts);
  addEventListener("hashchange", () => { const before = trial.choices; readTrials(); trialsChanged(before, true); if (searchIsReady && new URLSearchParams(location.hash.slice(1)).has("trials")) tellTrials(); });
  onTrickling((isTrickling) => { pageTrickles = isTrickling; renderStartNote(); });

  // The map opens where the places are, or on all countries, so that the first tiles loaded are those in view.
  mapView.map.setMinZoom(settings.leastZoom);
  const places = keptPlacePoints(true);
  if (startedAgain && startedAgain.view) mapView.map.jumpTo(startedAgain.view);
  else if (places.length) mapView.map.fitBounds(opensCloser(places) ? boundsOf(places) : boundsAround(places), { padding: 80, maxZoom: opensCloser(places) ? zoomOfOnePlace() : 9, duration: 0 }); else showAllCountries();
  // Until the tiles are there, the countries show as rough grey shapes.
  let shapes = null;
  const showShapes = (countryState) => mapView.showOverview(shapes, Object.fromEntries(Object.keys(shapes).map((key) => [key, countryState])));
  downloadJson("overview.json").then((outlines) => { if (drawn && drawn.count) return; shapes = outlines; showShapes("waiting"); }).catch(() => { /* the shapes are a convenience */ });

  // What says which timetables there are. The tiles do not wait for it; the first search does.
  const described = loadManifest().then(async (loaded) => {
    manifest = loaded; countryIndex = await loadCountryIndex(manifest, true);
    if (!countryIndex) throw new Error("The list of countries could not be loaded.");
    if (startedAgain) for (const key of startedAgain.keys) countryIndex.setsLeftOut.add(key);
    countries = describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true);
  });
  described.catch(() => { /* told below */ });

  // If the device closed the page in the middle of a long list (no memory left), the mark is still there: do not run into it again.
  let markKept = false;
  try { markKept = sessionStorage.getItem(LONG_RUN_MARK) === "yes"; sessionStorage.removeItem(LONG_RUN_MARK); } catch (error) { /* no session storage */ }
  const markLongRun = (isRunning) => { try { if (isRunning) sessionStorage.setItem(LONG_RUN_MARK, "yes"); else sessionStorage.removeItem(LONG_RUN_MARK); } catch (error) { /* no session storage */ } };
  addEventListener("pagehide", () => markLongRun(false));

  const made = await createRegionMap({
    mapView, isPhone: isPhoneDevice(), ticketNow: () => state.ticketMode, kindNow: () => state.kindOfDay,
    getRegions: async (mark, folder) => { await described; const regions = regionsInUse = await openRegions(countryIndex, manifest, mark, folder); if (regions) countries = regions.countries; renderStartNote(); return regions; },
    onChange(what) {
      if (!regionMap) return;
      if (what === "names") { namePlaces(); if (state.selection) { bringNameOf(state.selection.tile); nameSelection(); renderSelection(); } return; }
      if (what === "tiles") { drawSoon(); if (state.selection) { if (!state.selection.named) bringNameOf(state.selection.tile); nameSelection(); renderSelection(); } return; }
      if (what === "waits") { renderSelection(); return; }
      if (what === "values" || what === "done") { showValuesSoon(); showSightsSoon(); openUpSoon(); }
      if (what === "failed" || what === "search") { renderStartNote(); renderCalculations(); markLongRun(regionMap.searchesLeft() > settings.placesNamedPerTile || Boolean(regionMap.listProgress())); }
      if (what === "done") { triedAgain = false; if (state.places.length) setTimeout(forgetOutdatedFiles, 5000); renderSwitches(); setTimeout(renderStoredNote, 1500); namePlaces(); }
      renderStatus();
    },
  });
  // At most one painting in a tenth of a second while the first tiles come in.
  let drawTimer = 0;
  const drawSoon = () => { if (!drawTimer) drawTimer = setTimeout(() => { drawTimer = 0; drawHexagons(true, regionMap.isMoving()); if (shapes && drawn && drawn.count) { showShapes("drawn"); shapes = null; } if (state.selection) renderSelection(); }, Math.max(60, 2 * lastPaintMilliseconds)); };
  regionMap = made; tiles = made.tiles; regionMap.moved();
  loadingText = ""; loadingShare = null; renderStartNote();

  await tiles.bring(keptPlacePoints());
  restore();
  heldBack = markKept && state.places.length > settings.placesNamedPerTile;
  setUpLists(); renderSwitches(); renderDayparts(); renderPlaces(); renderLists(); renderMarkers(); renderCalculations(); renderStatus();
  // A link to a ready-made list is opened before anything is calculated; otherwise the lists are fetched on the side.
  const linked = linkInAddress(), listsLoaded = loadPrestoredLists().catch(() => { /* the page works without them */ });
  if (linked) {
    await listsLoaded;
    if (openLinkedList(linked)) { persist(); renderSwitches(); renderDayparts(); renderPlaces(); renderMarkers(); if (state.places.length && !startedAgain) showPlaces(80, 0); }
  }
  spot = spotInAddress(); if (spot) showSpot();
  addressFollows = true; renderLists();
  listsLoaded.then(() => renderLists());
  refreshValues();
  setUpPrinting({ mapView, places: () => state.places.map((place) => ({ name: place.name, latitude: tiles.point(place.tile)[0] / 1e7, longitude: tiles.point(place.tile)[1] / 1e7 })), isComplete: () => regionMap.state.isDone && !refreshWaits, sources: sourcesText });
  globalThis.germanyTravelTimes = { state, settings, regionMap, tiles, map: mapView.map, mapView, manifest: () => manifest, countries: () => countries, countryIndex: () => countryIndex,
    aheadAt, isReady: () => searchIsReady, isComplete: () => regionMap.state.isDone && !refreshWaits, trialChoice, linkToShownList, valueOfTile: valueAt, wantedNow: () => middleFirst([...targetOfPlaces()]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })), countedPlaces: () => countedJobs.length, shares: () => Array.from(shares || []), drawn: () => drawn,
    tileAtPoint: (latitude, longitude) => tiles.at(latitude, longitude), lastPaintMilliseconds: () => lastPaintMilliseconds,
    // names the picture as it is painted: equal texts mean equal pixels
    pictureMark: () => { const canvas = mapView.hexagonCanvas, pixels = new Uint32Array(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.buffer); let mark = 7; for (let at = 0; at < pixels.length; at++) mark = Math.imul(mark ^ pixels[at], 16777619); return canvas.width + "x" + canvas.height + "-" + (mark >>> 0).toString(16); } };
  await described;
  // The walking tables hold station numbers; they are only right together with the stations file they were built for.
  if (manifest.tiles.stations_identifier !== manifest.stations.identifier || manifest.footpaths.stations_identifier !== manifest.stations.identifier)
    throw new Error("The data files of this site do not belong together (stations and walking tables). Nothing was calculated.");
  await outlinesOfPlaces(); await closeExpired();
  const lookAgain = () => closeExpired().catch(() => { /* at the next look */ });
  document.addEventListener("visibilitychange", lookAgain); setInterval(lookAgain, settings.millisecondsBetweenExpiryLooks);
  mapView.showCredits(allCredits()); renderSources(); renderAbout(); renderCountries(); renderPlaces(); renderSelection();
  searchCanStart();
}
// Once a visit, when the first picture is complete: files of an earlier version of the site leave this browser.
let isTidied = false;
async function forgetOutdatedFiles() {
  if (isTidied || !countryIndex) return; isTidied = true;
  const files = await regionMap.currentFiles(); if (files) await keepOnlyDataFiles([...files, ...dataFilesOf(manifest), ...countryFilesOf(countryIndex)]);
}
// The names of the stations: for tiles chosen on the map, and for the search when the address search does not answer.
let namesLoading = null;
function loadStationNames() {
  if (!namesLoading) namesLoading = (async () => { canonicalStations = await loadCanonicalStations(countries); stations = await loadStations(manifest, countries, canonicalStations); nameSelection(); renderSelection(); namePlaces(); })().catch(() => { namesLoading = null; /* names are a convenience */ });
  return namesLoading;
}
// All countries between the panels.
function showAllCountries() {
  const isNarrow = innerWidth <= 700, side = element("side").getBoundingClientRect();
  mapView.map.fitBounds(settings.boundsOfAllCountries, { padding: isNarrow ? { top: 60, bottom: 10, left: 6, right: 6 } : { top: 10, bottom: 10, left: Math.max(10, Math.round(side.right - element("map").getBoundingClientRect().left) + 10), right: 50 }, duration: 0 });
  // On a phone the height is more than enough: the southern edge goes down to the legend, so that no other continent fills the rest.
  if (isNarrow) mapView.map.panBy([0, mapView.map.project([settings.boundsOfAllCountries[0][0], settings.boundsOfAllCountries[0][1]]).y - (element("map").clientHeight - 125)], { duration: 0 });
}
const boundsOf = (points, east = 0, north = 0) => { const latitudes = points.map((point) => point[0]), longitudes = points.map((point) => point[1]); return [[Math.min(...longitudes) - east, Math.min(...latitudes) - north], [Math.max(...longitudes) + east, Math.max(...latitudes) + north]]; };
const boundsAround = (points) => boundsOf(points, 0.6, 0.4);
const placesBounds = () => (opensCloser(state.places) ? boundsOf : boundsAround)(state.places.map((place) => tiles.point(place.tile).map((degrees) => degrees / 1e7)));

start().catch((error) => {
  loadingText = ""; renderStatus(); element("statusLine").textContent = "The page could not start";
  console.error(error); showFailure(error);
});
