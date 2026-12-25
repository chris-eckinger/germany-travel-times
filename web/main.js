// The page: places, switches, dayparts, search, and the wiring between the map, the calculations and the colours.
import { spotPicture } from "./spotpicture.js";
import { renderWeek } from "./week.js";
import { arrivingNotHere, WHEN_DAYPARTS, START_HOURS, sameHours, cleanHours, hoursInAddress, hoursFromAddress, nameOfHours, hoursOf, stretchesOf, tripPicker } from "./when.js";
import { withoutNumber } from "./sharednames.js";
import { borderOfPicture } from "./beforeline.js";
import { settings, KINDS_OF_DAY, DIRECTIONS, TICKET_MODES, TICKET_PAGE, TRIALS, ACROSS_PLACES, CHANGE_TIMES, ON_TRIAL, residentsAround, townSizes } from "./settings.js";
import { compareNumbersOf, compareBordersAt, COMPARE_BUTTON, COMPARE_BUTTON_AGAIN, COMPARE_END, compareSentence, COMPARE_COLOURS } from "./compare.js";
import { NO_FAIRNESS, averageOf, fairnessOf } from "./fairness.js";
import { DOWNLOAD_FAILED, dataFilesOf, download, downloadJson, fetchDataFile, keepOnlyDataFiles, loadManifest, onTrickling } from "./data.js";
import { largerTowns } from "./towns.js";
import { loadCountryIndex, countryFilesOf, expiredCountries, countryAt, loadOutlinesAt, describeCountries, loadCanonicalStations, countriesApart, groupOfStations } from "./countries.js";
import { hourShares, minutesOfTile, restGreyFor, colourOf, rangeOf, colourNumbersOf, COLOUR_LIST as ALL_COLOURS, FIELD_ENDS, COLOUR_RANGES, rangeLabel, borderText, minutesText, NO_CONNECTION_COLOUR } from "./combine.js";
import { createRegionMap, isPhoneDevice } from "./regionmap.js";
import { timetableMark } from "./regions.js";
import { openStartMap, START_COLOURS, START_WAITING } from "./startmap.js";
import { openRegions, setsInFailure, startWithoutSets, takeStartWithout } from "./regionsets.js";
import { createMapView, CREDITS, GERMAN_CREDITS } from "./mapview.js";
import { search, loadStations, loadTrainStations, placeNameOf, townMeant } from "./search.js";
import { followRestingFinger } from "./slide.js";
import { KNOWN_GAPS, missingNeighbours, TOWNS_WITHOUT_BUSES, TOWNS_PERHAPS_WITHOUT_BUSES, townWithoutBuses, TICKET_COUNTRIES } from "./coverage.js";
import { setUpPrinting } from "./printing.js";
import { escapeText, markNames, nameText, useNames, writeHtml, writeText } from "./words.js";
import { loadSourceOutlines, sourcesInWords, sourcesSeen, writeSources } from "./sources.js";

const element = (identifier) => document.getElementById(identifier);
const DEFAULT_DAYPARTS = [
  { name: "Morning", hours: [6, 7, 8, 9], weight: 2 }, { name: "Day", hours: [10, 11, 12, 13, 14, 15], weight: 1 },
  { name: "Evening", hours: [16, 17, 18, 19], weight: 2 }, { name: "Night", hours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5], weight: 0 },
];                                   // the night has weight 0: "Overall" leaves it out until the visitor gives it a weight
// The parts of the day as they were until 23 December 2026, with the night counted. Whoever never changed them gets those of today.
const EARLIER_DAYPARTS = DEFAULT_DAYPARTS.map((daypart) => (daypart.name === "Night" ? Object.assign({}, daypart, { weight: 1 }) : daypart));
const sameDayparts = (one, other) => one.length === other.length && one.every((daypart, index) => daypart.name === other[index].name && daypart.weight === other[index].weight && [...daypart.hours].sort().join() === [...other[index].hours].sort().join());
const state = { places: [], direction: "from", kindOfDay: "weekday", ticketMode: "all", changeTime: "usual", filterMinutes: 0, filterFrom: 0, residentsFrom: 0, residentsTo: 0, townFrom: 0, townTo: 0, nearFrom: 0, nearTo: 0, prepareViews: null, dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1, when: null, timeIs: "leaving", selection: null, ownLists: [], awayPlaces: [] };   // awayPlaces: kept places in a country that is not switched on, as they were kept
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

// "Now": a part of the day for the moment, always the last one, and what was chosen before it. Clock and day are those of the timetables.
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
// Trial "day": a slider under the colours goes through the day, an hour at a step from 4:00 to 3:00 in the night; at its left end stands the whole day again. It is a part of
// the day for the moment, like "Now", and nothing of it is kept. The hours are those of the clock at the places; where that is not one clock, or not the start, the page's own.
const FIRST_HOUR_OF_SLIDER = 4; let hourWanted = null, hourTimer = 0;
const slidPart = () => { const part = nowPart(); return part && part.isSlid ? part : null; };
function clockOfSlider() {
  const shifts = new Set(state.places.map((place) => clockShiftAt(place.tile))); if (shifts.size === 1 && (state.direction === "from" || shifts.has(0))) return { shift: [...shifts][0], text: "" };
  return { shift: 0, text: " (Central European Time)" };
}
function slideTo(step) {
  const before = slidPart(), from = before ? beforeNow : { kindOfDay: state.kindOfDay, activeDaypart: nowPart() ? beforeNow.activeDaypart : state.activeDaypart }; endNow(true);
  if (step) {
    const { shift, text } = clockOfSlider(), local = (FIRST_HOUR_OF_SLIDER + step - 1) % 24, hour = (local - shift + 24) % 24;
    beforeNow = { ...from, kindOfDay: state.kindOfDay };
    state.dayparts = [...state.dayparts, { name: "leaving " + local + ":00\u2013" + (local + 1) + ":00" + text, hours: [hour], weight: 1, isNow: true, isSlid: true, step }]; state.activeDaypart = state.dayparts.length - 1;
  }
  renderDayparts(); refreshValues(); renderDaySlider();
}
// While a finger slides, the map takes the latest hour as soon as it has finished the one before; the words beside the slider follow at once.
function slideSoon() {
  clearTimeout(hourTimer); if (hourWanted === null) return;
  const { step, at } = hourWanted; if (regionMap.isComplete() || performance.now() - at > 1000) { hourWanted = null; slideTo(step); return; }
  hourTimer = setTimeout(slideSoon, 30);
}
function renderDaySlider() {
  const row = element("dayRow"), slider = element("daySlider"), isOn = trialChoice("day") === "on" && !whenIsOn(); if (!isOn && slidPart()) { endNow(true); renderDayparts(); }
  row.hidden = !isOn || !state.places.length || !regionMap; if (row.hidden) return;
  if (hourWanted === null) slider.value = String(slidPart() ? slidPart().step : 0);
  const step = Number(slider.value), local = (FIRST_HOUR_OF_SLIDER + step - 1) % 24, text = step ? "from " + local + ":00 to " + (local + 1) + ":00" : "all day";
  element("dayValue").textContent = text; slider.setAttribute("aria-valuetext", text);
  slider.oninput = () => { hourWanted = { step: Number(slider.value), at: performance.now() }; renderDaySlider(); slideSoon(); };
}
// Trial "when": one element for day, part of the day, hours and "Now" (when.js). While it is on, its parts of the day stand in for the visitor's own, which wait in whenAside as they
// were. state.when: what was chosen in it, { hours } or { own: true } for the visitor's own parts; null: what follows from the parts, else its start setting.
let whenAside = null, whenWanted = null, whenTimer = 0, picker = null;
// Trial "newdesign": what lies around the map is put together by newdesign.js; it moves the elements of this page and uses what is handed over in designParts().
let design = null, story = null, storyPage = null, placesAsked = null;                    // placesAsked: "three" or "none" from a link, for trying the design without touching the visitor's own places
const designStands = () => document.documentElement.classList.remove("designComing");
const whenIsOn = () => Boolean(design) || trialChoice("when") === "on" || trialChoice("whenplace") === "inside";
const usualDayparts = () => (whenAside ? WHEN_DAYPARTS : DEFAULT_DAYPARTS), visitorsDayparts = () => (whenAside || state).dayparts.filter((daypart) => !daypart.isNow);
function endWhen() {
  if (!whenAside) return;
  endNow(true); state.dayparts = whenAside.dayparts; state.activeDaypart = whenAside.activeDaypart; whenAside = null;
}
// Brings the parts of the day in line with the trial and with state.when. Called after both; doing it twice changes nothing.
function settleWhen() {
  const hasOwn = !sameDayparts(visitorsDayparts(), DEFAULT_DAYPARTS);      // the new design has no parts of one's own with weights: whoever kept some gets the start setting there, and they stay kept
  if (!whenIsOn() || !design && (state.when ? state.when.own : hasOwn)) { endWhen(); return; }
  if (slidPart()) endNow(true); if (whenAside && nowPart()) return;
  if (!whenAside) { endNow(true); whenAside = { dayparts: state.dayparts, activeDaypart: state.activeDaypart }; }
  const before = whenAside.dayparts[whenAside.activeDaypart], hours = state.when && state.when.hours ? state.when.hours : before && !(design && (hasOwn || state.when)) ? before.hours : START_HOURS, part = WHEN_DAYPARTS.findIndex((one) => sameHours(one.hours, hours));
  state.dayparts = structuredClone(WHEN_DAYPARTS); state.activeDaypart = sameHours(hours, START_HOURS) ? -1 : part;
  if (state.timeIs === "arriving" || state.activeDaypart < 0 && !sameHours(hours, START_HOURS)) { state.dayparts.push({ name: nameOfHours(hours, state.timeIs === "arriving"), hours: [...hours], weight: 0 }); state.activeDaypart = state.dayparts.length - 1; }
}
let choicesOfTurn = null;                                 // what the slider "Show tiles" offers waits while the wheel turns: finding its ends costs half of each map with 49 places
function setWhen(when) { endNow(true); state.when = when; settleWhen(); whenWanted = choicesOfTurn = null; boxesOfTurn.clear(); persist(); renderDayparts(); refreshValues(regionMap && regionMap.isComplete() && regionMap.timeIs() === state.timeIs); renderLists(); prepareNextHours(); }
// The hours next to those chosen, two each way: worked out ahead while the picker is open and nothing else is to be done.
let nextHoursTimer = 0, turnsTo = 1;                      // turnsTo: the way the wheel turned last, that hour comes first
function prepareNextHours() {
  clearTimeout(nextHoursTimer); if (!regionMap) return; const isWanted = whenAside && picker.isOpen() && !nowPart() && state.activeDaypart >= 0; if (isWanted && !regionMap.isComplete()) { nextHoursTimer = setTimeout(prepareNextHours, 150); return; }
  const hours = isWanted ? state.dayparts[state.activeDaypart].hours : [];
  regionMap.prepareHours(hours.length ? [1, -1, 2, -2].map((by) => by * turnsTo).map((by) => hourShares([{ hours: hours.map((hour) => (hour + by + 24) % 24), weight: 1 }], -1)) : []);
}
// While the wheel turns only the map, the legend and the picker follow; the searches are the same for every hour. The rest comes with setWhen when it stands.
function passHours(hours) {
  const before = state.when && state.when.hours; if (before) turnsTo = sameHours(before, hours.map((hour) => (hour + 1) % 24)) ? -1 : 1;
  choicesHeld = choicesOfTurn = choicesOfTurn || filterChoices(); endNow(true); state.when = { hours }; settleWhen(); try { showOtherHours(); renderWhen(); } finally { choicesHeld = null; }
  prepareNextHours();
}
// Like the slider of "day": while a finger drags, the element follows at once, and the map takes the latest hours as soon as it has finished the ones before.
function whenSoon() {
  clearTimeout(whenTimer); if (!whenWanted) return;
  const { hours, at } = whenWanted; if (regionMap.isComplete() || performance.now() - at > 1000) { whenWanted = null; passHours(hours); return; }
  whenTimer = setTimeout(whenSoon, 30);
}
// Where the page has times by hour of arrival, this says "", else why not. Times of leaving are never shown under "Arrive by".
const arriveWhyNot = () => arrivingNotHere({ places: new Set(wantedJobs().map(keyOf)).size, most: regionMap && regionMap.limits.isPhone ? settings.arrivingMostPlacesOnPhones : settings.arrivingMostPlaces });
const isArriving = () => state.timeIs === "arriving", inTime = (hours) => (isArriving() ? "arriving " + hours.replace(/^(leaving|arriving) /, "") : hours);
const clockNote = element("clockNote");                  // the new design has it only while one of the places has another clock
function renderWhen() {
  const isOn = whenIsOn(), { notes, own } = picker; if (!isOn) picker.close(true); element("whenBox").hidden = !isOn; element("kindOfDaySwitch").hidden = isOn; element("hoursSection").hidden = Boolean(whenAside);
  const note = clockNote, matters = state.places.some((place) => clockShiftAt(place.tile));      // open where a place has another clock, else under "More"
  if (!whenAside) { if (note.nextElementSibling !== element("overallHint")) element("overallHint").before(note); } else if (matters) { if (note.parentElement !== notes) notes.append(note); } else if (design) note.remove(); else if (note.nextElementSibling !== own) own.before(note);
  if (!isOn) return;
  picker.draw({ days: KINDS_OF_DAY, kindOfDay: state.kindOfDay, isNow: Boolean(nowPart()) && !whenWanted, isOwn: !whenAside, hasOwn: !whenAside || !sameDayparts(visitorsDayparts(), DEFAULT_DAYPARTS), isArriving: state.timeIs === "arriving", whyNoArriving: arriveWhyNot(), isInside: trialChoice("whenplace") === "inside",
    hours: whenWanted ? whenWanted.hours : state.activeDaypart < 0 ? START_HOURS : state.dayparts[state.activeDaypart].hours });
}
function prepareWhen() {
  picker = (design ? design.tripPicker : tripPicker)(element("whenBox"), {
    move: (hours) => { whenWanted = { hours, at: whenWanted ? whenWanted.at : performance.now() }; renderWhen(); whenSoon(); }, rest: () => { if (whenWanted || state.when) setWhen(whenWanted ? { hours: whenWanted.hours } : state.when); },
    choose: (hours) => { if (!design && sameHours(hours, START_HOURS)) state.timeIs = "leaving"; setWhen({ hours: cleanHours(hours) }); }, own: () => { state.timeIs = "leaving"; setWhen({ own: true }); }, arrive: (isOn, hours) => { state.timeIs = isOn && !arriveWhyNot() ? "arriving" : "leaving"; setWhen({ hours: cleanHours(hours) }); },
    now: () => { if (design) { const { hour, kindOfDay } = momentNow(); delete setAside.kindOfDay; whenWanted = null; state.kindOfDay = kindOfDay; setWhen({ hours: [hour] }); renderSwitches(); return; } state.timeIs = "leaving"; if (!whenAside) { state.when = { hours: START_HOURS }; settleWhen(); } whenWanted = null; startNow(); switchesChanged(); }, hourNow: () => momentNow().hour, toggled: () => { renderSwitches(); prepareNextHours(); },
    day: (key) => { endNow(); delete setAside.kindOfDay; state.kindOfDay = key; switchesChanged(); } });
}
// Whoever comes back to the page later gets the hour that runs then.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !nowPart() || slidPart()) return;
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
let example = null;                                      // the place shown as an example; it is never kept, and the first own place takes its seat
// The visitor's own places and choices, as they are kept.
const ownNow = () => ({ places: state.places.filter((place) => place !== example).map(keptPlace).concat(state.awayPlaces),
  direction: state.direction, kindOfDay: setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode: setAside.ticketMode || state.ticketMode, changeTime: setAside.changeTime || state.changeTime, filterMinutes: state.filterMinutes, filterFrom: state.filterFrom, residentsFrom: state.residentsFrom, residentsTo: state.residentsTo, townFrom: state.townFrom, townTo: state.townTo, nearFrom: state.nearFrom, nearTo: state.nearTo, prepareViews: state.prepareViews, across: acrossPlaces, dayparts: visitorsDayparts(), nightApart: true, activeDaypart: (whenAside || beforeNow || state).activeDaypart, when: state.when, timeIs: state.timeIs, ...(design && (listInUse || listKept) ? { listInUse: { own: (listInUse || listKept).own, name: (listInUse || listKept).name } } : {}) });
const placesOnly = () => JSON.stringify(state.places.map(keptPlace));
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
// near: town, district, street and house number of a place that was found as an address or a street, so that what is shared leaves out the number (sharednames.js). It stays on this device.
// near.isTapped: a spot chosen on the map, which is called after its nearest stop.
// apart: what the search has said about it, { name, and town, region or near }, so that two places of one name can say where they are (tellNamesakesApart).
const apartOfKept = ({ apart }) => { const said = apart && ["name", "town", "region", "near"].filter((key) => typeof apart[key] === "string").map((key) => [key, apart[key].slice(0, 80)]); return said && said.length ? { apart: Object.fromEntries(said) } : {}; };
// range: the times of the trip that the place accepts, { from, to } in minutes, 0 where there is no limit. It stays on this device too: no link carries it. limit: what an earlier version kept.
const rangeOfKept = ({ range, limit }) => { const [from, to] = [range ? range.from : 0, range ? range.to : limit].map((one) => (one > 0 && one <= 1440 ? Math.round(one) : 0)); return from && to && from >= to ? { from: 0, to } : { from, to }; };
const nearOf = ({ near, apart, range, limit }) => ({ ...apartOfKept({ apart }), ...(rangeOfKept({ range, limit }).from || rangeOfKept({ range, limit }).to ? { range: rangeOfKept({ range, limit }) } : {}), ...(near && near.isTapped === true ? { near: { isTapped: true } } : near && (near.town || near.street) ? { near: Object.fromEntries(["town", "district", "street", "number"].filter((key) => typeof near[key] === "string" && near[key]).map((key) => [key, near[key].slice(0, 80)])) } : {}) });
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
  if (!kept) { settleWhen(); return; }
  state.ownLists = listsOfKept(kept); takeOwn(kept, isSameTab());
}
// The minutes to the nearest city, whole steps of five; 0 and 0: the city itself; from alone: farther than that; to = 125: any time. Anything else counts as not set.
function takeNear(from, to) { const isStep = (one, last) => one > 0 && one <= last && one % 5 === 0, least = isStep(from, 120) ? from : 0, most = isStep(to, 125) ? to : 0, isRange = !most || least < most; state.nearFrom = isRange ? least : 0; state.nearTo = isRange && !(least && most === 125) ? most : 0; }
// Takes places and choices as ownNow() gives them. withFilter: the slider "Show tiles" too.
function takeOwn(kept, withFilter) {
  for (const place of Array.isArray(kept.places) ? kept.places : []) {
    const tile = tileOfKept(place);
    if (tile < 0 && hasKeptPoint(place)) state.awayPlaces.push(place);              // outside the countries of this map
    if (tile >= 0) state.places.push(placeOfKept(place, tile));
  }
  listKept = kept.listInUse && typeof kept.listInUse.name === "string" ? { own: Boolean(kept.listInUse.own), name: kept.listInUse.name } : null;
  if (DIRECTIONS.some((direction) => direction.key === kept.direction)) state.direction = kept.direction;
  takeChoice("kindOfDay", KINDS_OF_DAY, kept.kindOfDay); takeChoice("ticketMode", TICKET_MODES, kept.ticketMode); takeChoice("changeTime", CHANGE_TIMES, kept.changeTime);
  if (kept.across === "longest") acrossPlaces = kept.across;
  // The slider "Show tiles" comes back in the same tab only: on another day a map that is mostly grey looks broken.
  if (withFilter && kept.filterMinutes > 0 && kept.filterMinutes <= 1440) state.filterMinutes = Math.round(kept.filterMinutes);
  if (withFilter && kept.filterFrom > 0 && kept.filterFrom < 1440) state.filterFrom = Math.round(kept.filterFrom);
  if (withFilter) for (const key of ["residentsFrom", "residentsTo"]) if (residentsAround.steps.includes(kept[key])) state[key] = kept[key];
  if (withFilter) for (const key of ["townFrom", "townTo"]) if (townSizes.steps.includes(kept[key])) state[key] = kept[key];
  if (withFilter) takeNear(kept.nearFrom, kept.nearTo);
  if (typeof kept.prepareViews === "boolean") state.prepareViews = kept.prepareViews;
  if (Array.isArray(kept.dayparts) && kept.dayparts.length) {
    const dayparts = kept.dayparts.map((daypart) => ({ name: String(daypart.name || "?").slice(0, 40), weight: Number(daypart.weight) >= 0 ? Number(daypart.weight) : 0,
      hours: [...new Set((Array.isArray(daypart.hours) ? daypart.hours : []).filter((hour) => Number.isInteger(hour) && hour >= 0 && hour < 24))] }));
    state.dayparts = !kept.nightApart && sameDayparts(dayparts, EARLIER_DAYPARTS) ? structuredClone(DEFAULT_DAYPARTS) : dayparts;      // nightApart: kept since the night has weight 0
    if (Number.isInteger(kept.activeDaypart) && kept.activeDaypart >= -1 && kept.activeDaypart < dayparts.length) state.activeDaypart = kept.activeDaypart;
  }
  state.when = kept.when && kept.when.own === true ? { own: true } : kept.when && Array.isArray(kept.when.hours) ? { hours: cleanHours(kept.when.hours) } : null; state.timeIs = kept.timeIs === "arriving" ? "arriving" : "leaving"; settleWhen();
}

// ---------------------------------------------------------------------------------------------------------------------
// Calculations wanted, values, colours

const kindLabel = (key) => (KINDS_OF_DAY.find((kind) => kind.key === key) || { label: "Thursday" }).label;      // Thursday alone is only searched, never chosen (settings.dayBefore)
const arrow = (direction) => (direction === "to" ? "→" : "←");
const ticketText = (ticketMode) => (ticketMode === "deutschlandticket" ? " · D\u2011Ticket only" : "")   // the hyphen that does not break the line;
const changesText = (changes) => (changes === "longer" ? " \u00b7 longer changes" : "");
// Which trips these are, for the title of the map and for whatever leaves the page: ", D-Ticket only", ", longer changes" or "".
const tripsMeant = () => (ticketText(state.ticketMode) + changesText(state.changeTime)).replaceAll(" \u00b7 ", ", ");
// A view: one direction, one kind of day, one ticket setting and one change time. The one on screen is in state.
// Two places can lie in one tile and share a calculation; each keeps its own name. So a job knows its place. A symbol goes along with every copy, but not to the workers.
const OF_PLACE = Symbol("place"), placesAt = (tile) => state.places.filter((place) => place !== example && place.tile === tile);
const placeOfJob = (job) => { const there = state.places.filter((place) => place.tile === job.tile); return there.find((place) => place === job[OF_PLACE]) || there.find((place) => place.name === job.name) || there[0]; };
const joinNames = (names) => { const each = [...new Set(names)]; return each.length < 2 ? each.join("") : each.length < 4 ? each.slice(0, -1).join(", ") + " and " + each.at(-1) : each.slice(0, 2).join(", ") + " and " + (each.length - 2) + " more"; };
const jobOfPlace = (place, view = state) => ({ identifierText: place.identifierText, tile: place.tile, name: place.name, [OF_PLACE]: place, weight: place.weight, direction: view.direction, kindOfDay: view.kindOfDay, ticketMode: view.ticketMode, changes: view.changeTime, ...(place === example ? { isExample: true } : {}) });
// The map of one of the visitor's places alone, until "All" is pressed again. Only for looking: nothing of it is kept, and results prepared for other views stay those of all places.
let alone = null;
const MOST_FOR_ALONE = 6;
const mayBeAlone = () => state.places.length > 1 && (Boolean(design) || state.places.length <= MOST_FOR_ALONE);      // in the new design a tap on a name in the list, else a row in the legend
const placeAlone = () => (alone && mayBeAlone() && state.places.includes(alone) ? alone : null);
// "Who travels longer?": a line where two of the places travel equally long; on either side stands who travels longer. The times are taken every few
// pixels and smoothed, so that single tiles do not fray the line. Weights play no part: it is about each one's own trip.
const FRONT_STEP = 9, FRONT_SMOOTH = 3; let frontTimer = 0, frontText = "", frontKeeps = false, frontPlaces = "", frontView = "", frontNext = "";
// These words are in every saved picture and on paper, so they carry the names for others (sharedName).
const frontName = (job) => { const [first, ...rest] = shortNameOf(nameOfJob(job) && sharedName(placeOfJob(job) || job)).split(", "); if (!first) return "place " + (1 + state.places.indexOf(placeOfJob(job))); return !rest.length || rest.join(", ") === first ? first : [first, ...rest].join(", "); };
const showsFront = () => !isComparing() && !secondShown() && hasValues() && countedJobs.length >= 2 && countedJobs.length <= 6;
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
  if (suitsShown()) for (const field of times) for (let at = 0; at < field.length; at++) field[at] = -field[at];          // the longest of these is the shortest
  const even = times.map((field) => smoothed(field, wide, high)), lines = [], names = [], toMap = (x, y) => { const { lng, lat } = map.unproject([x * FRONT_STEP, y * FRONT_STEP]); return [lng, lat]; };
  // Half the width and height in pixels a text of the map needs. A ring keeps room for its name above or below it, and for the time that comes with a card.
  const roomOf = (text, most, letter) => ({ wide: Math.min(most, letter * text.length) / 2 + 4, high: 9 * Math.ceil(letter * text.length / most) + 2 });
  const taken = map.getZoom() >= settings.placeDotZoom + 0.5 ? [] : state.places.map((place) => { const [latitude, longitude] = tiles.point(place.tile), { x, y } = map.project([longitude / 1e7, latitude / 1e7]), room = roomOf(String(place.name || "").slice(0, 24) + " about 12 h 34", 182, 7.6); return { x, y, wide: room.wide, high: 2 * room.high + 12 }; });
  jobs.forEach((job, own) => {
    // Above 0: this place travels longest. Two places share one line, so the second needs none of its own.
    const lead = even[own].map((time, at) => { let other = -Infinity; for (let index = 0; index < jobs.length; index++) if (index !== own) { if (even[index][at] !== even[index][at]) return NaN; other = Math.max(other, even[index][at]); } return time - other; });
    let isCut = false;
    for (let y = 0; y + 1 < high; y++) for (let x = 0; x + 1 < wide; x++) {
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], values = corners.map(([cx, cy]) => lead[cy * wide + cx]); if (values.some((value) => value !== value)) continue;
      const cuts = []; for (let side = 0; side < 4; side++) { const a = values[side], b = values[(side + 1) % 4]; if ((a > 0) === (b > 0)) continue; const share = a / (a - b), [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4]; cuts.push(toMap(ax + share * (bx - ax), ay + share * (by - ay))); }
      if (cuts.length) isCut = true; if (jobs.length === 2 && own) continue; for (let cut = 0; cut + 1 < cuts.length; cut += 2) lines.push([cuts[cut], cuts[cut + 1]]);
    }
    // Its name stands on its side, some steps from the line, as near to the middle of the map as it can, and clear of the rings with their names.
    if (!isCut) return; let best = Infinity, spot = null; const clear = 6, text = (suitsShown() ? "" : "longer ") + (state.direction === "to" ? "to " : "from ") + frontName(job), around = roomOf(text, 140, 7.2), isFree = (x, y) => !taken.some((one) => Math.abs(x * FRONT_STEP - one.x) < one.wide + around.wide && Math.abs(y * FRONT_STEP - one.y) < one.high + around.high);
    for (let y = clear + 6; y < high - clear - 6; y++) for (let x = clear + 4; x < wide - clear - 4; x++) { if (!(lead[y * wide + x] > 0)) continue; let isClear = true, isNear = false;
      for (let turn = 0; turn < 8; turn++) { const dx = [1, 1, 0, -1, -1, -1, 0, 1][turn], dy = [0, 1, 1, 1, 0, -1, -1, -1][turn]; if (!(lead[(y + dy * 3) * wide + x + dx * clear] > 0)) isClear = false; const far = lead[(y + dy * clear) * wide + x + dx * (clear + 4)]; if (far <= 0) isNear = true; }
      if (!isClear || !isNear) continue; const away = Math.hypot(x - wide / 2, y - high / 2); if (away < best && isFree(x, y)) { best = away; spot = [x, y]; } }
    if (spot) names.push({ at: toMap(...spot), text });
  });
  return { lines, names, isLacking: lacking > known / 50 };
}
// Only where that one time is missing (the trial was switched on later, other hours) the times are fetched once and let go again.
function holdFrontTimes(on) { if (frontKeeps === on || document.querySelector("#twoAxes, #toScale")) return; frontKeeps = on; regionMap.keepTimes(on); }
function renderFront() {
  if (!mapView || !regionMap) return; const line = element("legendFront"), clear = () => { if (frontText) { frontText = ""; mapView.setFront([], []); line.hidden = true; } };
  // Of what the page makes small it keeps one time a tile and place, so that a view one comes back to needs nothing again.
  regionMap.keepOneTime(showsFront() || placeRangesInForce().length ? partsThatCount() : null);
  if (!showsFront()) { clearTimeout(frontTimer); holdFrontTimes(false); frontPlaces = frontView = frontNext = ""; clear(); return; }
  const places = JSON.stringify([countedJobs.map((job) => [keyOf(job), frontName(job)]), partsThatCount(), suitsShown()]), { lng, lat } = mapView.map.getCenter(), view = [places, lng, lat, mapView.map.getZoom(), mapView.map.getContainer().clientWidth, mapView.map.getContainer().clientHeight].join();
  if (view === frontView || view === frontNext) return;                                                                 // done, or under way already
  frontNext = view; clearTimeout(frontTimer);
  if (places !== frontPlaces) clear();                                                                                  // a line of other places would be wrong
  frontTimer = setTimeout(() => {
    frontNext = "";
    if (!showsFront() || mapView.map.isMoving() || !regionMap.state.isDone) { renderFront(); return; }
    const { lines, names, isLacking } = frontNow(); if (isLacking && !frontKeeps) { holdFrontTimes(true); renderFront(); return; }
    mapView.setFront(lines, names); frontPlaces = places; frontView = view;
    frontText = suitsShown() ? (lines.length ? "Line: the shortest trip changes here" : "Everywhere in view the same place has the shortest trip") : lines.length ? countedJobs.length === 2 ? "Line: about equally long for both" : "Line: the longest trip changes here" : "Everywhere in view the same place has the longest trip";
    line.hidden = false; line.classList.toggle("noLine", !lines.length); writeHtml(line, '<span aria-hidden="true"></span> ' + escapeText(frontText)); holdFrontTimes(false);
  }, 180);
}
function renderAlone() {
  if (design) return;
  let row = element("aloneSwitch"); if (!row) { if (!mayBeAlone()) return; row = document.createElement("div"); row.id = "aloneSwitch"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Times of which place"); element("legendTitle").after(row); }
  row.hidden = !mayBeAlone(); if (row.hidden) return;
  const choices = [[null, "All", "All places"], ...state.places.map((place, index) => [place, shortNameOf(place.name) || String(index + 1), place.name])], now = placeAlone();
  const mark = JSON.stringify(choices.map(([, label, title]) => [label, title]));
  if (row.dataset.mark !== mark) { row.dataset.mark = mark; row.replaceChildren(...choices.map(([, label, title]) => { const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.title = title; button.translate = label === "All"; return button; })); }
  choices.forEach(([place], number) => { const button = row.children[number]; button.classList.toggle("active", place === now); button.setAttribute("aria-pressed", String(place === now)); button.onclick = () => { if (placeAlone() === place) return; alone = place; refreshValues(); renderLegend(); }; });
}
const shortNameOf = (name) => name.replace(/^(S\+U|S|U) (?=\p{Lu})/u, "").replace(/,? *\b(Hauptbahnhof|Hbf|Bahnhof|Bf)\b.*$/u, "").trim();
useNames(() => [...state.places, here, state.selection].filter(Boolean).flatMap(({ name }) => [name, name.replace(/^Near /, ""), shortNameOf(name)]));
const wantedJobs = (view) => (heldBack ? [] : (!view && placeAlone() ? [placeAlone()] : state.places).filter((place) => place.weight > 0 || place === placeAlone()).map((place) => { const job = jobOfPlace(place, view); return !view && place === placeAlone() ? { ...job, weight: 1 } : job; }));

// The name of one calculation: a tile in one view.
const keyOf = (job) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode + (job.changes === "longer" ? "|longer" : "");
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
const hoursAreOwn = () => { const part = state.dayparts[state.activeDaypart], usual = part && usualDayparts().find((daypart) => daypart.name === part.name), before = state.dayparts.filter((daypart) => !daypart.isNow); return part ? Boolean(usual) && !part.isNow && !sameDayparts([{ ...part, weight: 0 }], [{ ...usual, weight: 0 }]) : !sameDayparts(before, usualDayparts()) && !sameDayparts(before, EARLIER_DAYPARTS); };
// The hours that count, when they follow each other and count alike: "18:00 to 23:00"; otherwise "".
function hoursInWords() {
  const counted = shares ? [...shares.keys()].filter((hour) => shares[hour] > 0) : [], starts = counted.filter((hour) => !(shares[(hour + 23) % 24] > 0)), clock = (hour) => String(hour).padStart(2, "0") + ":00";
  return starts.length === 1 && counted.every((hour) => Math.abs(shares[hour] - shares[counted[0]]) < 1e-6) ? clock(starts[0]) + " to " + clock((starts[0] + counted.length) % 24) : "";
}
const nightIsApart = () => state.activeDaypart < 0 && Boolean(shares) && !nightCounts() && nightsApart().length > 0;
// The card names the night with the other parts of the day (daypartLineOf); this line is for "Longest trip".
function nightLineOf(tile) {
  if (!nightIsApart() || !longestShown() || secondShown() || valueAt(tile) === null) return "";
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
// Trial "second": the spot that is the first meeting place, { tile, name, latitude, longitude }, or null; for this visit only. Works for long lists too.
let firstPlace = null;
const maySecond = () => trialChoice("second") === "on" && hasCode("second") && hasValues() && !isComparing() && !longestShown() && !suitsShown() && !placeAlone() && wantedJobs().length >= FEWEST_FOR_SECOND;
const secondShown = () => Boolean(firstPlace) && maySecond();
// Minutes to a tile for every place, by its key: Map, or null while they are not all known. Infinity: no connection.
function timesTo(tile, orShown) {
  const keys = [...new Set(wantedJobs().map(keyOf))], found = new Map(), isShort = placeTimesReady(), parts = isShort ? partsThatCount() : null;
  for (const key of keys) {
    const hours = regionMap.hoursAt(key, tile, orShown); if (!hours && (!isShort || regionMap.wholeValueAt(tile, orShown) === null)) return null;
    const time = isShort ? regionMap.timeAt(key, tile, parts, orShown) : hours.reduce((sum, minutes, hour) => sum + minutes * shares[hour], 0); found.set(key, time !== time || time >= settings.noConnectionMinutes ? Infinity : time);
  }
  return found;
}
function averageOfFirst() { const known = firstPlace && timesTo(firstPlace.tile), jobs = wantedJobs(); if (!known) return null; return jobs.reduce((sum, job) => sum + job.weight * known.get(keyOf(job)), 0) / jobs.reduce((sum, job) => sum + job.weight, 0); }
function askSecond(selection) {
  const own = selection ? placesAt(selection.tile) : [], known = own.length > 1 ? { name: joinNames(own.map((place) => place.name)) } : own[0] || selection;      // near: with it a shared name loses its house number
  firstPlace = selection ? { tile: selection.tile, latitude: tiles.point(selection.tile)[0] / 1e7, longitude: tiles.point(selection.tile)[1] / 1e7, name: known.name.replace(/^Near /, ""), near: known.near, of: own } : null;
  mapView.setHere(firstPlace); showValues(); renderSwitches();
  announce(firstPlace ? "The map now shows the average with a second meeting place beside " + firstPlace.name + "." : "One meeting place again.");
}
function renderSecond() {
  let row = element("secondRow"), button = element("secondButton"); if (firstPlace && (trialChoice("second") !== "on" || wantedJobs().length < FEWEST_FOR_SECOND)) { firstPlace = null; mapView.setHere(here); }
  if (!row) {
    if (trialChoice("second") !== "on") return;
    row = document.createElement("div"); row.id = "secondRow"; row.innerHTML = "<div id=\"secondSentence\"></div><button type=\"button\" id=\"secondEnd\" class=\"quiet\">Back to one meeting place</button>"; element("legendScale").after(row); element("secondEnd").onclick = () => askSecond(null);
    button = document.createElement("button"); button.type = "button"; button.id = "secondButton"; button.className = "quiet"; element("compareButton").before(button); button.onclick = () => askSecond(firstPlace ? null : state.selection);
  }
  const isOn = secondShown(), value = state.selection ? valueAt(state.selection.tile) : null; row.hidden = !isOn;
  button.hidden = !state.selection || !maySecond() || (!isOn && !(value > 0)); writeText(button, isOn ? "Back to one meeting place" : "What if there were a second meeting place?"); if (!isOn) return;
  const alone = averageOfFirst(); writeText(element("secondSentence"), "Two meeting places: " + firstPlace.name + (alone === null ? "" : " (alone " + minutesText(alone === Infinity ? NaN : alone) + ")") + " and a second one. Each tile: the average if the second were there and everybody went to the quicker of the two.");
}
// The lines of the card while a second meeting place is sought.
function secondLines(tile, value, detailed, main, orShown) {
  const isFirst = tile === firstPlace.tile, lines = [main + minutesText(value) + "</b>" + (value === value ? isFirst ? " on average, the first meeting place" : " on average with a second meeting place here" : "")]; if (!detailed || isFirst || value !== value) return lines;
  const known = timesTo(firstPlace.tile), own = timesTo(tile, orShown); lines.push(known && own ? escapeText(whoComes(wantedJobs().map((job) => ({ name: shortNameOf(nameOfJob(job)).split(",")[0], here: own.get(keyOf(job)), first: known.get(keyOf(job)) })), firstPlace.name)) : "<span class=\"quietText\">who would come here: calculating…</span>");
  return lines;
}
// Trial "suits": the map in the colour of the place with the shortest trip, from a button in the legend and only for this visit. The value of a tile stays the time.
let wantsSuits = false, suitsHtml = "";
const maySuit = () => trialChoice("suits") === "on" && hasCode("suits", () => { if (hasValues()) showValues(); }) && !firstPlace && !isComparing() && placeTimesReady() && countedKeys().length >= 2 && state.places.length <= MOST_SUITED && countedJobs.length === wantedJobs().length;
const suitsShown = () => wantsSuits && maySuit();
const suitNumberOf = (key) => countedKeys().indexOf(key);
const suitNames = () => countedKeys().map((key) => joinNames(countedJobs.filter((job) => keyOf(job) === key).map((job) => shortNameOf(nameOfJob(job)).split(",")[0])) || "Place " + (1 + suitNumberOf(key)));
function suitAt(tile, orShown) { const keys = countedKeys(), parts = partsThatCount(), times = keys.map((key) => regionMap.timeAt(key, tile, parts, orShown)); return times.every((time) => time === time) ? suitOf(times, times.length, keys.map((key, number) => number)) : NaN; }
function renderSuits() {
  let row = element("suitsRow"); const may = maySuit(), isOn = suitsShown(); document.body.classList.toggle("showsSuits", isOn); if (trialChoice("suits") !== "on") wantsSuits = false; if (!row && !may) return;
  if (!row) {
    row = document.createElement("div"); row.id = "suitsRow"; row.innerHTML = "<div id=\"suitsScale\"></div><button type=\"button\" id=\"suitsButton\" class=\"quiet\"></button>"; element("legendScale").after(row);
    element("suitsButton").onclick = () => { wantsSuits = !suitsShown(); showValues(); renderSwitches(); announce(wantsSuits ? "The map now shows whose trip is shortest." : "The map shows travel times."); };
  }
  row.hidden = !may; if (!may) return;
  element("suitsButton").textContent = isOn ? "Back to travel times" : "Whom does it suit best?";
  const scale = element("suitsScale"), html = isOn ? suitLegend(suitNames().map(escapeText), state.direction === "to") : ""; if (suitsHtml !== html) { suitsHtml = html; scale.innerHTML = html; }
}
// How evenly the trips of the places are shared, in per cent (fairness.js).
function fairnessAt(tile, counted, orShown) {
  const parts = partsThatCount(), times = counted.map((job) => regionMap.timeAt(keyOf(job), tile, parts, orShown)), weights = counted.map((job) => job.weight);
  return fairnessOf(times, weights);
}
// The value of a tile: minutes (NaN: no connection), or null while there is none. orShown: that of the tile drawn there will do.
const valueAt = (tile, orShown) => (regionMap && shares && countedJobs.length ? regionMap.valueAt(tile, orShown) : null);
const hasValues = () => Boolean(regionMap && shares && countedJobs.length);
// "Compare with here": the tile everything is compared with, { tile, latitude, longitude, name }, or null. It is for this visit
// only and is not kept. While that tile has no value (nothing calculated yet, no connection) the map shows travel times.
let here = null;
const hereValue = () => { const value = here ? valueAt(here.tile) : null; return value === null ? NaN : value; };
const isComparing = () => { const value = hereValue(); return value === value; };
// The tile looked at before the chosen one, { tile, name, ... }, or null. It stays when the card is closed, because on a phone
// the card covers the tiles that somebody wants to tap next. For this visit only.
let tappedBefore = null, tappedLast = null;
// Zoomed out, a finger never hits the same tile twice, and the neighbour can be half an hour better or worse: such a tap stands for no town ("changes" says nothing then).
const TAP_MEANS_A_SPOT_ZOOM = 8, isRoughTap = (selection) => !selection.named && selection.tappedAtZoom < TAP_MEANS_A_SPOT_ZOOM;
function noteTapped(selection) { selection.tappedAtZoom = mapView.map.getZoom(); if (tappedLast && tappedLast.tile !== selection.tile) tappedBefore = tappedLast; tappedLast = selection; }
function compareWith(selection) {
  here = selection ? { tile: selection.tile, latitude: tiles.point(selection.tile)[0] / 1e7, longitude: tiles.point(selection.tile)[1] / 1e7, name: (joinNames(placesAt(selection.tile).map((place) => place.name)) || selection.name).replace(/^Near /, ""), of: placesAt(selection.tile), near: (state.places.find((place) => place.tile === selection.tile) || selection).near } : null;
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
  writeHtml(element("compareBorders"), compareBordersAt(hereValue()).map(border).join(""));
  writeHtml(element("compareSentence"), markNames(isComparing() ? compareSentence(escapeText(here.name), countedJobs.map((job) => escapeText(nameOfJob(job))), state.direction === "to", longestShown())
    : valueAt(here.tile) === null ? "Calculating…" : escapeText(here.name) + " takes more than 24 h, so there is nothing to compare with."));
}
// Tells the region map how the hours and places become one value and how values become colours, and paints.
// The tiles whose own times are wanted wherever the map is. fingerTile: the one under a resting finger, for a phone at rest keeps only the averages.
let fingerTile = -1;
const watchedTiles = () => [state.selection ? state.selection.tile : -1, fingerTile, here ? here.tile : -1, firstPlace ? firstPlace.tile : -1, ...state.places.filter((place) => isCoordinates(place.name)).map((place) => place.tile), ...(tappedBefore ? [tappedBefore.tile] : [])];
function showValues(quietly) {
  // Between a switch and what follows one frame later nothing is drawn: the new view has no times yet, and the line of the view before would be lost.
  if (!regionMap || refreshWaits) return;
  if ((here || firstPlace) && !state.places.length) { here = firstPlace = null; mapView.setHere(null); }
  shares = hourShares(state.dayparts, state.activeDaypart);
  const counted = regionMap.countedInView(); countedJobs = shares ? wantedJobs().filter((job) => counted.has(keyOf(job))) : [];
  const isLongest = longestShown(), isSuits = suitsShown(), suitKeys = isSuits ? countedKeys() : [], isSecond = secondShown(), known = isSecond ? timesTo(firstPlace.tile) : null, isShortSecond = isSecond && placeTimesReady();
  const shown = { needsEachPlace: isLongest || isSuits || isShortSecond, mark: (shares ? shares.join() : "") + (isLongest ? "|longest" : "") + (isSuits ? "|suits " + suitKeys.join() : "") + (isSecond ? "|second " + firstPlace.tile + (known ? " " + [...known.values()].map((time) => time.toFixed(2)).join() : "") : ""), shares, longest: isLongest ? { parts: partsThatCount() } : null, second: isSecond && !isShortSecond ? { mark: firstPlace.tile + " " + shares.join(), ...(known ? { shares: Array.from(shares), first: new Map([...known].map(([key, time]) => [key, Math.min(time, settings.noConnectionMinutes)])) } : {}) } : null, across: isShortSecond && known ? { parts: partsThatCount(), valueOf: averageWithFirst(known), takesGaps: true } : null, beside: isSuits ? { parts: partsThatCount(), valueOf: (times, weights, count, keys) => suitOf(times, count, keys.map((key) => suitKeys.indexOf(key))) } : null, coloursMark: "", coloursOf: colourNumbersOf, keepsOld: true };
  shown.summits = showsSummits();
  // Before the map gets it: with the sliders of places in force it asks for the times of every place that a tile put away had lost.
  shown.places = placeRangesInForce().length ? { parts: partsThatCount(), list: [] } : null;
  regionMap.setShown(shown);
  if (wantsSummits()) loadSummits();
  askTimes();
  // A place without its name yet stays loaded: a phone lets go of what is out of view, and the name would never come.
  regionMap.watch(watchedTiles());
  if (isComparing()) setLineBefore([], "");                // this view knows no filter, so the line would have no meaning
  const comparedWith = hereValue(), range = rangeInForce(), ranges = placeRangesInForce(), residents = residentsInForce(), towns = townsInForce(), near = nearInForce(), areas = residentsMark(residents) + townsMark(towns) + nearMark(near); if (!restTimer) { setRestColour(); showsRest = Boolean(range || ranges.length || areas); }
  shown.places = ranges.length ? { parts: partsThatCount(), list: ranges, mark: ranges.map((one) => one.key + " " + rangeMark(one)).join(), others: rangeMark(range) + areas } : null; Object.assign(shown, { residents, towns, near, restNumber: ALL_COLOURS.length, waitingNumber: waitingNumber() });
  const groupsOfPlaces = countries ? groupsOfCountedPlaces() : null;
  if (groupsOfPlaces) Object.assign(shown, { groupOf: stationGroup, isApart: (group) => groupsOfPlaces.some((one) => one !== group), apartNumber: NOT_YET_NUMBER });
  shown.coloursMark = (groupsOfPlaces ? groupsOfPlaces.join() + "|" : "") + (comparedWith === comparedWith ? "compared with " + comparedWith : "") + (isSuits ? "suits" : "") + "|" + rangeMark(range) + (shown.places ? "|" + shown.places.mark : "") + areas + (areas ? "/" + waitingNumber() : "") + (design && !shares ? "|no hours" : "");
  // What the last visit's picture depends on besides places, view and data (keptpicture.js); "": it is not shown, nor this one kept. The groups
  // of countries above follow from the places and the data, and are known too late at the start to be part of it.
  shown.pictureMark = isSuits || isSecond || isLongest || ranges.length || comparedWith === comparedWith ? "" : [FIELD_ENDS.join(), SHOWN_COLOURS.join(), rangeMark(range)].join("|") + areas;
  shown.coloursOf = (values, beside) => {
    if (design && !shares) return colourNumbersOf(values).fill(waitingNumber());      // the old colours would stand for hours that no longer count
    const numbers = comparedWith === comparedWith ? compareNumbersOf(values, comparedWith, NOT_YET_NUMBER + 1) : colourNumbersOf(values);
    if (isSuits) for (let tile = 0; tile < numbers.length; tile++) if (values[tile] === values[tile]) numbers[tile] = beside && beside[tile] === beside[tile] ? SUIT_NUMBER + beside[tile] : NOT_YET_NUMBER;
    if (range) for (let tile = 0; tile < numbers.length; tile++) if (!passes(values[tile], range)) numbers[tile] = ALL_COLOURS.length;
    return numbers;
  };
  coloursNow = shown.coloursOf;
  drawHexagons(!quietly); renderSelection(); if (fingerTile >= 0 && tooltipAt) showTooltip(...tooltipAt); renderSummits(); renderResultTimes();
  if (!quietly && !isPainted && regionMap.state.isDone) { isPainted = true; renderStatus(); }
  closeCardOfPlace();
}
// Trial "summits": the minutes of the view, average or longest trip as chosen, at places that stand out. None while the map shows a comparison or
// for a time beyond the filter.
const wantsSummits = () => trialChoice("summits") === "on", showsSummits = () => wantsSummits();
// The colour a tile with this time has on the map now: comparison and the filter included.
let coloursNow = colourNumbersOf;
const colourOnMap = (value, tile = -1, orShown = false, suit = NaN) => SHOWN_COLOURS[tile >= 0 && !regionMap.passesPlaces(tile, orShown) ? ALL_COLOURS.length : coloursNow([value], [suit])[0]];
const colourOfValue = (value) => SHOWN_COLOURS[colourNumbersOf([value])[0]];
let summitsLoading = null, summitsShown = "";
// The files are fetched before anything asks for them: an addition that is missing must not stop the map. Another try after half a minute at the earliest.
function loadSummits() {
  if (summitsLoading) return;
  const { folder } = regionMap;
  summitsLoading = downloadJson(folder + "summits.json").then(async (found) => { await Promise.all([found.file, ...Object.values(found.sets).map((set) => set.file)].map((file) => fetchDataFile(folder + file))); regionMap.useSummits(found); })
    .catch(() => { setTimeout(() => { summitsLoading = null; }, 30000); });
}
// A ring with the name in bold at each of the visitor's places while the map is zoomed out: their traced tiles are too small to see there.
// With the trial "summits" they carry the time of their exact tile too, once there are several: one of them can be a good place to meet.
const timesOwnPlaces = () => showsSummits() && state.places.length > 1 && state.places.length <= 12 && !isComparing();
let dotsShown = "", dotsAreShared = false;                 // dotsAreShared: while a picture is made the rings carry the names for others
// One ring for the places of one tile, with their names below each other.
const linesOfNames = (names) => { const each = [...new Set(names)]; return (each.length < 4 ? each : [...each.slice(0, 2), "and " + (each.length - 2) + " more"]).join("\n"); };
const oneForEachTile = (places, rings) => rings.map((ring, number) => { const alike = places.flatMap((place, other) => (place.tile === places[number].tile ? [other] : [])); return alike.length < 2 ? ring : alike[0] === number ? { ...ring, name: linesOfNames(alike.map((other) => rings[other].name)) } : null; });
function ringsOf(places, names) {
  const isTimed = timesOwnPlaces(), range = rangeInForce(); return oneForEachTile(places, places.map((place, number) => { const value = isTimed ? regionMap.finalValueAt(place.tile) : null, hasTime = value !== null && value < settings.noConnectionMinutes && passes(value, range); return { point: tiles.point(place.tile).map((part) => part / 1e7), name: names[number], time: hasTime ? minutesText(value) : "", colour: hasTime && !suitsShown() ? colourOfValue(value) : "" }; }));
}
// While a spot is chosen, the name at the ring of each place carries its travel time, the same number as on the card; "" as long as it is not known. Not beside the mouse, and not for an only place: the card says it already.
function timesAtRings() {
  const { selection } = state; if (!selection || state.places.length < 2 || !hasValues() || isComparing() || !shares || !countedJobs.length) return [];
  const { tile } = selection, value = valueAt(tile), jobs = wantedJobs(), counted = jobsAt(tile); if (value === null || isPartial(tile) || regionMap.isApartAt(tile) || jobs.length > settings.placesNamedPerTile || jobs.length > 1 && !placeTimesReady() || counted.length < jobs.length) return [];
  const parts = partsThatCount(); return state.places.map((place) => { const job = place.tile !== tile && counted.find((one) => one.tile === place.tile); return job ? minutesText(counted.length === 1 ? value : regionMap.timeAt(keyOf(job), tile, parts)) : ""; });
}
// With "More" the card grows down to the legend at most and scrolls from there. Where the picture of the hours would then lie out of sight, it stands right under the lines, with "Add as place" and "Less"
// in one row below it (isTight); so much the card always shows, even over the legend.
function fitCard() {
  const card = element("selectionCard"), own = card.getBoundingClientRect(), legend = element("legend").getBoundingClientRect(), hours = document.getElementById("hoursBox"), isBeside = legend.left >= own.right || legend.right <= own.left || !legend.height;
  if (card.hidden || card.classList.contains("showsLess") || isBeside) { card.classList.remove("isTight"); card.style.removeProperty("--cardRoom"); return; }
  const room = legend.top - 8 - own.top, lines = element("selectionValues").getBoundingClientRect().bottom - own.top + card.scrollTop, picture = hours && !hours.hidden ? hours.offsetHeight + 6 : 0;
  card.classList.toggle("isTight", picture > 0 && room < lines + picture + (narrowScreen.matches ? 190 : 155));      // the buttons between the lines and the picture
  card.style.setProperty("--cardRoom", Math.round(Math.max(room, lines + picture + 60)) + "px");
  card.classList.toggle("isLow", card.clientHeight < lines + picture + 48);      // sideways not even that fits: then the row lies below the picture instead of over it
}
function renderPlaceDots() {
  if (dotsAreShared || !mapView || !tiles) return; if (!towns && [...state.places, state.selection].some((one) => one && needsTown(one))) loadTowns();      // paper cannot wait for the town
  const times = timesAtRings(), dots = ringsOf(state.places, state.places.map((place) => String(place.name || ""))).map((dot, number) => (dot && times[number] ? { ...dot, time: "", colour: "", beside: times[number] } : dot)).filter(Boolean), now = JSON.stringify(dots); if (now === dotsShown) return; dotsShown = now; mapView.setPlaceDots(dots);
}
function renderSummits() {
  renderPlaceDots();
  const range = rangeInForce(), isOn = showsSummits() && state.places.length && !isComparing();
  const rows = isOn ? regionMap.summitsInView(mapView.map.getZoom(), null).filter(({ value }) => value < settings.noConnectionMinutes && passes(value, range)).map((row) => Object.assign(row, { text: minutesText(row.value), colour: colourOfValue(row.value) })) : [];
  const now = rows.length ? mapView.map.getZoom().toFixed(2) + rows.map((row) => row.latitude + row.text + row.colour).join() + state.places.map((place) => place.tile).join() : ""; if (now === summitsShown) return;
  summitsShown = now; mapView.showSummits(rows, false);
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
// The line around what was within the filter time before the day, the direction or the ticket changed.
const BEFORE_TOO_SMALL = "Line of before: too small here. Zoom in and switch again.";
let viewShown = null, lineBeforeText = "";
function setLineBefore(lines, text) { if (!text && !lineBeforeText) return; lineBeforeText = text; mapView.setLineBefore(lines); renderLineBefore(); }
function renderLineBefore() { const line = element("legendBefore"); line.hidden = !lineBeforeText; writeHtml(line, '<span aria-hidden="true"></span> ' + escapeText(lineBeforeText)); }
function keepLineBefore() {
  const now = { kindOfDay: state.kindOfDay, direction: state.direction, ticketMode: state.ticketMode, changeTime: state.changeTime, rest: JSON.stringify([state.places.map((place) => [place.tile, place.isOn, place.weight]), state.dayparts, state.activeDaypart, acrossPlaces, state.timeIs]) }, last = viewShown;
  viewShown = now;
  if (!last) return;
  if (last.rest !== now.rest) { setLineBefore([], ""); return; }
  const changed = [["kindOfDay", KINDS_OF_DAY], ["direction", DIRECTIONS], ["ticketMode", TICKET_MODES], ["changeTime", [{ key: "usual", label: "usual changes" }, { key: "longer", label: "longer changes" }]]].filter(([key]) => last[key] !== now[key]);
  if (!changed.length) return;
  const picture = regionMap.drawn();
  // An unfinished picture has no true border: an earlier line stays. Work that goes on behind a picture with every tile in its colour (finer tiles, a tapped spot) does not count.
  const isWhole = regionMap.state.isDone || Boolean(picture && picture.count && picture.coloured === picture.count && countedJobs.length === wantedJobs().length); if (!isWhole) return;
  if (!filterWords() || !picture) { setLineBefore([], ""); return; }
  const { west, east } = mapView.box(0), width = mapView.map.getContainer().clientWidth * (picture.box.east - picture.box.west) / (east - west);
  const lines = borderOfPicture(mapView.hexagonCanvas, picture.box, width, [SHOWN_COLOURS[ALL_COLOURS.length], SHOWN_COLOURS[NOT_YET_NUMBER], SHOWN_COLOURS[SHOWN_COLOURS.length - 1]]);
  setLineBefore(lines, lines.isTooSmall ? BEFORE_TOO_SMALL : !lines.length ? "" : "Line: " + changed.map(([key, options]) => options.find((option) => option.key === last[key]).label.replace(/^[←→] /, "")).join(", ") + ", " + filterWords());
}
// isOnlyHours: the same places and view with other hours; then the tiles need not be painted anew.
function refreshValues(isOnlyHours) {
  if (!regionMap) return;
  keepLineBefore(); if (isArriving() && arriveWhyNot()) { state.timeIs = "leaving"; settleWhen(); persist(); renderDayparts(); } regionMap.setTime(state.timeIs);
  regionMap.want(middleFirst([...targetOfPlaces()]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })));
  batchTotal = regionMap.searchesLeft(); if (isOnlyHours === true) showOtherHours(true); else showValues(); renderStatus(); renderSwitches();
}
function showOtherHours(atRest) { showValues(true); if (regionMap.repaintHours({ colours: SHOWN_COLOURS, waitingNumber: waitingNumber() }, atRest)) renderLegend(); else drawHexagons(true); }
// What was tapped is painted first, and the map is worked out after that frame. Several taps until then are worked out once.
let refreshWaits = false;
function refreshAfterThisFrame() {
  if (refreshWaits) return;
  refreshWaits = true; requestAnimationFrame(() => setTimeout(() => { refreshWaits = false; refreshValues(); }));
}
let refreshScheduled = false;
function refreshValuesSoon() { if (!refreshScheduled) { refreshScheduled = true; requestAnimationFrame(() => { refreshScheduled = false; refreshValues(); }); } }

// The start map (startmap.js): as long as there is no place, the tiles show the average time to everyone. Its file is asked for once the first tiles are
// painted, so nothing waits for it, and not with data saving on. Without it the page starts with grey tiles.
let startMap = null, startMapAsked = false;
const mayShowStartMap = () => !state.places.length && !state.awayPlaces.length, showsStartMap = () => Boolean(startMap) && mayShowStartMap();
function bringStartMap() {
  const file = regionMap.index.startMap;
  if (startMapAsked || !file || !mayShowStartMap() || !drawn || !drawn.count || (navigator.connection && navigator.connection.saveData)) return;
  startMapAsked = true;
  openStartMap(regionMap.folder + file, regionMap.index.regions.length).then((opened) => { startMap = opened; if (showsStartMap()) { drawHexagons(true); renderSelection(); } }).catch(() => { /* the page is whole without it */ });
}
const startMapWords = () => "to everyone in the " + startMap.countries + " countries on this map";
function startMapLine(tile, detailed) {
  const minutes = regionMap.startMinutesAt(tile); if (minutes !== minutes) return "";
  const time = minutes === Infinity ? "over 24 h</b> to almost everyone in the " + startMap.countries + " countries on this map" : "about " + minutesText(5 * Math.round(minutes / 5)) + "</b> on average " + startMapWords();
  return (detailed ? "<b class=\"mainTime\" style=\"--here:" + startMap.colourOfMinutes(minutes) + "\">" : "<b>") + time + (detailed ? ", Monday to Thursday by day<br><span class=\"quietText\">People over 24 h away count as 24 h.<span class=\"startBuses\"> Where buses are missing in the timetables, places look farther than they are.</span></span>" : "");
}
function renderStartLegend() {
  const isStart = showsStartMap(); let box = element("startLegend"); document.body.classList.toggle("showsStartMap", isStart);
  if (!isStart || (box && box.childElementCount)) return;
  if (!box) { box = document.createElement("div"); box.id = "startLegend"; element("legendScale").after(box); }
  const { borders, said } = settings.startMap, colours = START_COLOURS.slice(0, borders.length + 1), hours = (minutes) => minutesText(minutes);
  const field = (colour, title) => "<span title=\"" + title + "\" style=\"background:" + colour + "\"></span>";
  box.innerHTML = "<div id=\"startScale\"><div class=\"startPart\"><div class=\"legendBar\">" + colours.map((colour, at) => field(colour, at < borders.length ? "under " + hours(borders[at]) : "almost 24 h")).join("") + "</div><div class=\"startEnds\">" +
    borders.map((border, at) => (said[border] ? "<span style=\"left:" + (100 * (at + 1) / colours.length).toFixed(2) + "%\">" + said[border] + "</span>" : "")).join("") + "<span class=\"last\">almost 24 h</span></div></div>" +
    "<div class=\"startBeyond\"><div class=\"legendBar\">" + field(settings.noConnectionColour, "over 24 h to almost everyone") + "</div><div class=\"startEnds\"><span class=\"last\">over</span></div></div></div>" +
    "<div id=\"startText\"><span class=\"startMore\">Hours by public transport. </span>Average over all residents of the " + startMap.countries + " countries on this map, Mon–Thu by day. People over 24 h away count as 24 h. <span class=\"startMore\">Where buses are missing in the timetables, places look farther than they are.</span></div>";
}

// Paints the tiles of the visible part of the map and a margin around it. whileMoving: the map is still being dragged or
// zoomed; then a small change of zoom alone is no reason to paint again, as the picture is stretched with the map.
let lastPaintEnd = 0, lastPaintMilliseconds = 0;
function drawHexagons(evenIfUnmoved, whileMoving) {
  if (!regionMap) return;
  const isStart = showsStartMap(); regionMap.setStartMap(isStart ? startMap : null);
  const start = performance.now();
  if (!regionMap.paint(isStart ? { colours: START_COLOURS, waitingNumber: START_WAITING } : { colours: SHOWN_COLOURS, waitingNumber: waitingNumber(), oldFrom: NEW_COLOURS.length }, evenIfUnmoved, whileMoving)) return;
  drawn = regionMap.drawn(); bringStartMap(); lastPaintEnd = performance.now(); lastPaintMilliseconds = lastPaintEnd - start;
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
  return choicesBetween(hasValues() ? regionMap.range() : { smallest: 1, largest: 0 });
}
function choicesBetween({ smallest, largest }) {
  if (smallest > largest) return [];
  const stops = filterStops(), stopAbove = (value) => { const number = stops.findIndex((stop) => stop > value); return number < 0 ? stops.length - 1 : number; };
  return stops.slice(stopAbove(smallest), stopAbove(largest) + 1);
}
// Where the two handles of the filter stand. Between two neighbouring choices lies one step of the track; the left handle stands before a step, the right one
// behind it, so with both numbers equal one step still passes. The times chosen are brought onto the choices, towards more tiles. null: no filter here.
function filterSteps() {
  if (isComparing()) return null;                    // trial "compare": the scale of differences knows no filter
  return stepsAmong(filterChoices(), { from: state.filterFrom, to: state.filterMinutes });
}
function stepsAmong(choices, wanted) {
  const last = choices.length - 1; if (last < 1) return null;
  const to = !wanted.to || wanted.to >= choices[last] ? last : choices.findIndex((choice) => choice >= wanted.to);
  return { choices, last, to, from: Math.min(to, choices.filter((choice) => choice <= wanted.from).length) };
}
// Both limits: { from, to } in minutes, 0 where there is none; null when everything passes. A tile with exactly the time "from" passes, one with "to" does not.
const rangeInForce = () => rangeOfSteps(filterSteps(), { from: state.filterFrom, to: state.filterMinutes });
function rangeOfSteps(steps, chosen) {
  if (!steps) return null;
  // Every time shown lies outside what the visitor chose, for example after a second place: the choice stays, and the map says so (renderEmptyHint).
  if ((chosen.to && chosen.to < steps.choices[0]) || chosen.from >= steps.choices[steps.last]) return { ...chosen };
  const from = steps.from ? steps.choices[steps.from - 1] : 0, to = steps.to === steps.last ? 0 : steps.choices[steps.to]; return from || to ? { from, to } : null;
}
// The slider of each place: which trips to it, or from it, are short and long enough. Only where the page knows the single trips of a tile, so with several places and not with a long list.
// Its positions are the same times as those of "Show tiles", as far as trips of this place in view take so long.
const offersPlaceRanges = () => Boolean(regionMap) && isSeveralOn(wantedJobs().length), noRange = { from: 0, to: 0 };
const countedJobOf = (place) => wantedJobs().find((job) => job.tile === place.tile);
function placeSteps(place) {
  const job = isComparing() || !offersPlaceRanges() || !placeTimesReady() || !hasValues() ? null : countedJobOf(place); if (!job) return null;
  return stepsAmong(choicesBetween(regionMap.rangeOfPlace(keyOf(job), partsThatCount())), place.range || noRange);
}
// The places with a time of their own now: [{ key, from, to, place }].
function placeRangesInForce() {
  if (!regionMap || !state.places.some((place) => place.range)) return [];
  return state.places.flatMap((place) => { const range = place.range ? rangeOfSteps(placeSteps(place), place.range) : null; return range ? [{ key: keyOf(countedJobOf(place)), ...range, place }] : []; });
}
const passes = (value, range) => !range || !(value < range.from) && (!range.to || value < range.to);
const rangeMark = (range) => (!range ? "0" : range.from ? range.from + "-" + range.to : String(range.to));
const rangeText = ({ from, to }) => (!from ? "within " + timeText(to) : to ? timeText(from) + " to " + timeText(to) : timeText(from) + " or more");
// The colours behind the numbers: the scale, "> 24 h", the grey beyond the filter, "not calculated yet", the steps of a comparison.
const SUIT_COLOURS = settings.suitColours, MOST_SUITED = SUIT_COLOURS.length, FEWEST_FOR_SECOND = 5;
const NEW_COLOURS = [...ALL_COLOURS, settings.restGreys.colours[0], settings.notCalculatedYetColour, ...COMPARE_COLOURS, ...SUIT_COLOURS.flat()], SUIT_NUMBER = NEW_COLOURS.length - SUIT_COLOURS.flat().length;
// The same colours faded, for what is still that of the direction or day before.
const partsOfColour = (colour) => colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\d+/g).map(Number), greyParts = partsOfColour(settings.notCalculatedYetColour);
const fadedColour = (colour) => colour && "rgb(" + partsOfColour(colour).slice(0, 3).map((part, index) => Math.round(settings.oldColourShare * part + (1 - settings.oldColourShare) * greyParts[index])).join(",") + ")";
// Last the grey of tiles not calculated yet while a filter is on that leaves out others in the pale grey: the two cannot be told apart otherwise.
const SHOWN_COLOURS = [...NEW_COLOURS, ...NEW_COLOURS.map(fadedColour), settings.notYetWithFilterColour];
const waitingNumber = () => (state.places.length && (rangeInForce() || placeRangesInForce().length || residentsInForce() || townsInForce() || nearInForce()) && (isNight || SHOWN_COLOURS[ALL_COLOURS.length] === settings.restGreys.colours[0]) ? SHOWN_COLOURS.length - 1 : NOT_YET_NUMBER);
// The grey of the tiles left out goes by the colours at the edge of the range: one while one handle is at rest, else two.
function restColourWanted() {
  const range = rangeInForce(), ranges = placeRangesInForce(), isAnywhere = ranges.length || residentsInForce() || townsInForce() || nearInForce(), numberOf = (isPast) => { const step = FIELD_ENDS.findIndex(isPast); return step < 0 ? FIELD_ENDS.length : step; }; if (isNight) return nightColours.NIGHT.tiles.rest; if (!range && !isAnywhere) return settings.restGreys.colours[0];
  // The time of a single place and the residents nearby leave out tiles anywhere, not only at the edge: then every colour of the range can lie beside the grey.
  if (isAnywhere) { const first = range && range.from ? numberOf((end) => end > range.from) : 0, last = range && range.to ? numberOf((end) => end >= range.to) : FIELD_ENDS.length; return restGreyFor(Array.from({ length: last - first + 1 }, (none, at) => first + at)); }
  if (suitsShown()) return settings.restGreys.colours[2];
  return restGreyFor([...(range.from ? [numberOf((end) => end > range.from)] : []), ...(range.to ? [numberOf((end) => end >= range.to)] : [])]);
}
let restTimer = 0, showsRest = false;
// The greys of the tiles without a colour: by day light ones, at night dark ones. Says whether they changed.
function setGreys() {
  const notYet = greyNotYet(), isOther = SHOWN_COLOURS[NOT_YET_NUMBER] !== notYet; SHOWN_COLOURS[NOT_YET_NUMBER] = START_COLOURS[START_WAITING] = notYet; SHOWN_COLOURS[NEW_COLOURS.length + NOT_YET_NUMBER] = fadedColour(notYet);
  SHOWN_COLOURS[SHOWN_COLOURS.length - 1] = isNight ? nightColours.NIGHT.tiles.waitingWithFilter : settings.notYetWithFilterColour; return setRestColour() || isOther;
}
const greyNotYet = () => (isNight ? nightColours.NIGHT.tiles.waiting : settings.notCalculatedYetColour);
// A grey as it looks on the map, for the small fields in the words: at night a light ground lies under it.
const asOnMap = (colour) => (isNight ? "color-mix(in srgb, " + colour + " calc(var(--tileStrength) * 100%), " + nightColours.NIGHT.under + ")" : colour);
function setRestColour() {
  const colour = restColourWanted(), at = ALL_COLOURS.length, isOther = SHOWN_COLOURS[at] !== colour; if (!isOther) return false;
  SHOWN_COLOURS[at] = colour; SHOWN_COLOURS[NEW_COLOURS.length + at] = fadedColour(colour); return true;
}
// While a handle moves, the grey stays as it is: on the way pale and strong colours take turns, and the whole map would flash. It changes once the handle has rested for a moment.
function setRestColourSoon() {
  clearTimeout(restTimer); restTimer = 0; if (!showsRest) setRestColour(); showsRest = Boolean(filterWords());
  restTimer = setTimeout(() => { restTimer = 0; if (setRestColour()) showFilter(); }, settings.restGreys.restsAfter);
}
const timeText = (minutes) => (minutes >= 60 && minutes % 60 === 0 ? minutes / 60 + " h" : minutesText(minutes));
// While the map moves, called once per frame before the map is drawn, so that new tiles stand in that same frame: with a pause twice as
// long as the last painting took, except when the view has left the painted picture.
function drawWhileMoving() { if (performance.now() - lastPaintEnd >= 2 * lastPaintMilliseconds || regionMap.isOverEdge()) drawHexagons(false, true); }

// ---------------------------------------------------------------------------------------------------------------------
// Legend, status, calculation list

// The page's own names of dayparts are written small within a line; a visitor's names stay as they are.
const nameInSentence = (name) => (usualDayparts().some((daypart) => daypart.name === name) ? name.toLowerCase() : name);
const LEGEND_IN_WORDS = "Colours: green up to 30 minutes, blue up to 1 hour, yellow to orange up to 2 hours, light to dark red up to 6 hours, purple up to 24 hours, mauve beyond.";
const OLD_COLOURS_TEXT = " Faded: as before the change.";
// While a list is being calculated, the heading says of how many places the map already shows the average.
// Two places on one tile share a search: the picture is whole when all searches are in, not when they are as many as the places.
// While the places take turns (placesInTurn in regionmap.js) every tile in colour counts at least so many of them; null when none or all do.
const placesThrough = () => { const all = new Set(wantedJobs().map(keyOf)).size, fewest = countedJobs.length ? regionMap.fewestInView() : 0; return fewest && fewest < all ? { fewest, all } : null; };
const placesSoFar = () => { const wanted = wantedJobs().length, searches = new Set(wantedJobs().map(keyOf)).size, fewest = countedJobs.length ? regionMap.fewestInView() : 0; return fewest && fewest < searches ? (design ? "" : "at least ") + fewest + " of your " + wanted + " places so far" : ""; };
// The new design has one place for what lasts, under the colours (newdesign.js draws it), and there only the most important stands: something is wrong with the
// connection or the files, not calculated, weight 0, no hour, and else what is being calculated. { title: over the colours, strong, more, label and run: its button, isBad }
let lasting = null;                                     // what showStartNote says, in the new design
const noHourCounts = () => state.places.length > 0 && !hourShares(state.dayparts, state.activeDaypart);
function messageNow() {
  if (lasting) return lasting; const count = state.places.length; if (!count || example || !regionMap) return null;
  if (heldBack) return { title: count + " places, not calculated", strong: "", more: "The page closed last time, probably because the memory ran out. A shorter list helps.", label: "Calculate anyway", run: () => { heldBack = false; placesChanged(); } };
  if (!wantedJobs().length) return { title: "No average", strong: "Every place has weight 0.", more: "Give at least one a weight." };
  if (noHourCounts()) return { title: count > 1 ? "Average, no hour" : "No hour", strong: "No hour is chosen.", more: "Choose at least one under “When?”." };
  return null;
}
// The open list by its name, as long as it is unchanged: "ESN East (8 places)". What stands in brackets at the end of a name, and more than 26 letters, is left out here.
function openListText() {
  const current = state.places.length > 1 && !example && prestoredLists.length ? currentList() : null; if (!current) return design && listInUse && state.places.length > 1 && !example ? shortListName(listInUse.name) + ", changed" : "";
  return shortListName((current.own ? state.ownLists : prestoredLists)[current.index].name) + " (" + state.places.length + " places)";
}
function shortListName(own) { const name = String(own), short = name.replace(/\s*\([^)]*\)$/, "") || name; return short.length > 26 ? short.slice(0, 25).trimEnd() + "…" : short; }
let legendTitleText = "";                               // as written: a translating browser changes what stands on the page
function renderLegend() {
  if (!choicesHeld) renderFilter(); renderAlone(); renderFront();      // while hours turn the sliders wait: asking for their ends takes the values of every tile seen, also far from the view
  const title = element("legendTitle"), scale = element("legendScale"), note = element("legendNote");
  const daypartText = state.activeDaypart < 0 ? (hoursAreOwn() ? "your own hours" : nightIsApart() ? "except nights" : "all hours") : (hoursAreOwn() ? "your own " : "") + (design && design.partWords(state.dayparts[state.activeDaypart].name) || nameInSentence(state.dayparts[state.activeDaypart].name));
  renderCompareLegend(); renderStartLegend(); renderSuits(); renderSecond();
  // One place by its name when that is short, several as what they are, an average.
  const count = state.places.length, way = state.direction === "to" ? "to" : "from", onlyName = count === 1 ? String(state.places[0].name) : "";
  // With several places the first word says that it is an average. The name of an open list stands there when it all fits on one line; the line over the panel has it too.
  const isSeveral = count > 1 && !placeAlone(), whole = ", " + kindLabel(state.kindOfDay) + ", " + inTime(daypartText) + tripsMeant();
  // The new design says the day only when it is not Mon–Thu, in the words of its lines. Words that are read out or printed always have the day.
  const ending = design ? design.titleEnding(hoursAreOwn() ? daypartText : "") + tripsMeant() : whole;
  const start = longestShown() ? "Longest trip " + way + " " : isSeveral ? "Average " + way + " " : way === "to" ? "To " : "From ", listText = isSeveral && !placesSoFar() ? openListText() : "", withName = listText && (nameThatFits(title, listText, start, ending) || design && listText.replace(/ \(\d+ places\)$/, ""));      // the new design rather takes a second line
  const placesText = isSeveral ? (placesSoFar() ? start + placesSoFar() : withName ? start + withName : start + (wantedJobs().length < count ? wantedJobs().length + " of " : "") + count + " places")
    : example ? "Example: " + way + " " + example.name : onlyName && onlyName.length <= 20 ? start + onlyName : start + (placeAlone() ? shortNameOf(alone.name) + " alone" : "your places");
  // Before the first place the heading says what the map is about.
  const titleText = suitsShown() ? "Whom does it suit best?" + ending.replace(/^,/, "") : secondShown() ? "With a second meeting place, " + count + " places" + ending : showsStartMap() ? "How far everyone is: average travel time from each spot" : !state.places.length ? "Travel times by public transport" : design && messageNow() && messageNow().title ? messageNow().title : (isComparing() ? (longestShown() ? "Longest trip compared with " : "Compared with ") + here.name + " (" + minutesText(hereValue()) + ")" : placesText) + (design && isSeveral && placesSoFar() ? "" : ending);
  legendTitleText = ending !== whole && titleText.endsWith(ending) ? titleText.slice(0, -ending.length) + whole : titleText; writeText(title, titleText); renderWordsSoon(); scale.setAttribute("role", "img"); scale.setAttribute("aria-label", LEGEND_IN_WORDS);
  // The scale is fixed, so it is drawn once: one bar per range with its shades, the end values underneath.
  if (!scale.childElementCount) {
    for (const range of [...COLOUR_RANGES, { name: "beyond", label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }]) {
      const part = document.createElement("div"); part.className = "legendRange"; part.dataset.range = range.name;
      const bar = document.createElement("div"); bar.className = "legendBar";
      for (const colour of range.colours) { const field = document.createElement("span"); field.style.background = colour; bar.append(field); }
      const ends = document.createElement("div"); ends.className = "legendEnds";
      // Only the borders between the fields; the label above already names the ends.
      ends.style.justifyContent = "space-evenly"; ends.innerHTML = range.borders.map((border) => "<span>" + borderText(border) + "</span>").join("");
      // Each number under a tick at the border it stands for, as on a syringe or a ruler. Of three the middle one has only its tick: "3 4 5" would run together to 345. The ranges get the room their numbers need.
      part.style.flex = ({ short: 46, easy: 54, medium: 30, far: 38, veryFar: 58, beyond: 34 })[range.name] + " 1 0px"; part.style.minWidth = "max-content"; ends.style.cssText = "position:relative;height:1.55em;margin-top:0";
      [...ends.children].forEach((number, index, all) => { if (all.length === 3 && index === 1) { number.title = number.textContent + " h"; number.textContent = "\u00a0"; } number.style.cssText = "position:absolute;top:0;transform:translateX(-50%);padding-top:3px;line-height:1.2;background:linear-gradient(currentColor,currentColor) center top/1px 4px no-repeat;left:" + 100 * (index + 1) / range.colours.length + "%"; });
      const label = document.createElement("div"); label.className = "legendRangeLabel"; label.innerHTML = rangeLabel(range).replace(/ min$/, "<span class=\"legendUnit\"> min</span>");
      part.append(label, bar, ends); scale.append(part);
    }
  }
  const wanted = wantedJobs().length, apart = element("legendApart"), isApart = placesAreApart();
  // What the grey of tiles that nothing joins to the places means.
  const hasGrey = hasValues() && regionMap.hasApart(), isFarOut = hasValues() && mapView.map.getZoom() < settings.countriesInViewZoom;
  const shownRange = hasValues() ? rangeInForce() : null; apart.hidden = !isApart && !hasGrey && !isFarOut && !shownRange; apart.classList.toggle("onlyRange", !isApart && !hasGrey && !isFarOut);      // on a laptop the note below says it
  if (!apart.hidden) writeHtml(apart, isApart ? "<b>" + APART_TEXT + "</b>" : (shownRange ? "<span class=\"rangeWords\"><span class=\"swatch\" style=\"background:" + asOnMap(SHOWN_COLOURS[ALL_COLOURS.length]) + "\"></span> everything " + (!shownRange.from ? "beyond " + timeText(shownRange.to) : shownRange.to ? "outside " + rangeText(shownRange) : "under " + timeText(shownRange.from)) + ".</span> " : "") + (!hasGrey && !isFarOut ? "" : (hasGrey ? "<span class=\"swatch\" style=\"background:" + settings.notCalculatedYetColour + "\"></span> " : "") + (hasGrey ? "or without" : "Without") + " colour: no travel times here yet."));
  if (isApart || showsStartMap()) { writeHtml(note, ""); return; }
  if (!hasValues()) {
    const swatchOf = (colour) => "<span class=\"swatch\" style=\"background:" + asOnMap(colour) + "\"></span>";
    writeHtml(note, !state.places.length ? "Choose a place to colour the map. " + swatchOf(SHOWN_COLOURS[NOT_YET_NUMBER]) + " the tiles, without travel times yet." : !wanted ? (heldBack ? "Not calculated: see the note under Places." : "Every place has weight 0.") : !shares ? "No hour counts: give a daypart hours and a weight."
      : "Calculating… " + swatchOf(SHOWN_COLOURS[waitingNumber()]) + " not calculated yet." + (regionMap && regionMap.hasOld() ? OLD_COLOURS_TEXT : ""));
    return;
  }
  const parts = [nightCounts() ? "Average travel time by timetable, door to door, with walking and waiting, nights included. A journey by day is often shorter." : "Average travel time by timetable, door to door, with walking and waiting."];
  if (longestShown()) parts.unshift("Each tile shows the time of whoever travels longest.");
  if (suitsShown() || secondShown()) parts.shift();                         // the scale with the names says it all
  const range = rangeInForce(), isAnywhere = placeRangesInForce().length || residentsInForce() || townsInForce() || nearInForce();
  if (filterWords()) parts.unshift("<b>" + escapeText(filterWords().replace(/^./, (letter) => letter.toUpperCase())) + ".</b> <span class=\"swatch\" style=\"background:" + asOnMap(SHOWN_COLOURS[ALL_COLOURS.length]) + "\"></span> everything " + (!isAnywhere && !range.from ? "beyond." : isAnywhere || range.to ? "else." : "quicker."));
  writeHtml(note, markNames(parts.join(" ")) + (regionMap.hasOld() ? OLD_COLOURS_TEXT : ""));
}

// Whether the last tiles of the view are painted too: they are known a moment earlier, and the state line says "ready" only with the painting.
let isPainted = true;
// "To ", or with another measure than the average "Longest trip to ".
function measureWords() {
  const way = state.direction === "to" ? "to " : "from ", measure = longestShown() ? "Longest trip " : "";
  return measure ? measure + way : way[0].toUpperCase() + way.slice(1);
}
// The page's usual picture, nothing chosen besides places, direction and day: the line then says what the map is about, for whoever opens a shared link sees a
// coloured map at once. An open list stands there by its name; what has no room goes, first the number of places, then the name (the legend has both).
const isPlainPicture = () => !suitsShown() && !longestShown() && !placeAlone() && !nowPart() && state.activeDaypart < 0 && wantedJobs().length === state.places.length && state.ticketMode === TICKET_MODES[0].key && state.changeTime === CHANGE_TIMES[0].key && !filterWords();
// Whether a text has room on one line of an element. Asked often with the same text, so the answer is kept.
let lineMeasure = null; const oneLineAnswers = new Map(), boxesOfTurn = new Map();
function fitsOnOneLine(box, text) {
  const key = box.id + innerWidth + text; if (oneLineAnswers.has(key)) return oneLineAnswers.get(key);
  if (!lineMeasure) lineMeasure = document.createElement("canvas").getContext("2d");
  // While hours turn, every hour brings another text, but the box stays: its width and font are asked once, for each asking makes the browser lay the page out.
  let own = choicesOfTurn && boxesOfTurn.get(box); if (!own) { own = { room: box.clientWidth - 2, font: getComputedStyle(box).font }; if (choicesOfTurn) boxesOfTurn.set(box, own); }
  const { room } = own; lineMeasure.font = own.font; const answer = lineMeasure.measureText(text).width <= room;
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
const saysTapForTime = () => !hasSeenTime && !state.selection && !example && !filterWords() && hasValues();
function sawTimeOf(tile) { if (hasSeenTime || state.places.some((place) => place.tile === tile) || !hasValues() || valueAt(tile) === null) return; hasSeenTime = true; renderStatus(); }
function renderStatus() {
  const line = element("statusLine"), fill = element("progressFill"), bar = element("progressBar");
  let text = loadingText, fraction = loadingText ? loadingShare : null, busy = Boolean(loadingText), heard = "Calculating";
  if (!loadingText && regionMap) {
    const wanted = wantedJobs().length, { failure, searching, searchSeconds, isDone } = regionMap.state, open = regionMap.searchesLeft();
    if (!isDone) isPainted = false;
    const isReady = isDone && isPainted;
    if (failure) text = "Stopped";
    else if (heldBack) text = state.places.length + " places · not calculated" + (design ? "" : " (see the note under Places)");
    else if (!state.places.length) text = "Search or tap the map to choose a place";
    else if (design && (open || !isReady) && !(open && isReady) && (open ? wanted : wanted && shares) && !(open && !countedJobs.length && regionMap.bytesLoading() > 1e6)) {
      const places = placesThrough(), isMany = wanted > settings.placesNamedPerTile; batchTotal = Math.max(batchTotal, open); const number = batchTotal - open + 1; busy = true; fraction = null;
      if (isMany && (open || places || regionMap.listProgress() || countedJobs.length < wanted)) { text = (places ? places.fewest + " of " + places.all : "Calculating " + wanted) + " places. This can take a few minutes."; fraction = places ? places.fewest / places.all : (regionMap.listProgress() || {}).fraction || null; }      // a long list comes area by area, each with all its places
      else if (open) { text = "Calculating" + (batchTotal > 1 ? " " + number + " of " + batchTotal : "") + (searching ? ": " + searching.job.direction + " " + nameOfJob(searching.job) : ""); fraction = batchTotal > 1 ? (number - 0.5) / batchTotal : null; }
      else text = "Working out the tiles in view…";
    }
    else if (open && isReady) { text = saysTapForTime() ? "Ready here · tap a spot for its time" : "Ready here · still calculating farther away"; busy = true; fraction = null; }      // the view is finished, the search goes on beyond it
    else if (open && !countedJobs.length && regionMap.bytesLoading() > 1e6) { heard = "Loading timetables"; text = heard + " · " + Math.round(regionMap.bytesLoading() / 1e6) + " MB so far"; busy = true; fraction = null; }
    else if (open) {
      // Two places on one tile share a calculation, so there can be fewer calculations than places.
      batchTotal = Math.max(batchTotal, open);
      const number = batchTotal - open + 1, secondsLeft = searchSeconds.length ? open * searchSeconds.reduce((sum, seconds) => sum + seconds, 0) / searchSeconds.length : 0;
      text = "Calculating " + number + " of " + batchTotal + (batchTotal > settings.placesNamedPerTile && secondsLeft ? " · " + (secondsLeft < 50 ? "under a minute" : "about " + Math.round(secondsLeft / 60) + " min") + " left" : "") + (searching ? ": " + arrow(searching.job.direction) + " " + nameOfJob(searching.job) : "");
      fraction = batchTotal > 1 ? (number - 0.5) / batchTotal : null; busy = true;
    } else if (regionMap.listProgress()) { const { fraction: done } = regionMap.listProgress(); text = "Calculating travel times by public transport"; fraction = done || null; busy = true;
    } else if (wanted && shares && !isReady) { const places = design && placesThrough(); text = places ? places.fewest + " of " + places.all + " places so far" : countedJobs.length < wanted && wanted > 1 ? "Calculating travel times by public transport" : "Working out the tiles in view…"; busy = true; fraction = null; }
    else if (saysTapForTime()) text = ["By public transport · tap a spot for its time", "Public transport · tap for a time"].find((one, last) => last || fitsOnOneLine(line, one));
    else if (example && isPlainPicture()) text = "Example: by public transport " + state.direction + " " + example.name;
    else if (isPlainPicture()) text = plainPictureText(line);
    else text = measureWords() + (placeAlone() ? shortNameOf(alone.name) + " alone" : (wanted < state.places.length ? wanted + " of " : "") + state.places.length + (state.places.length === 1 ? " place" : " places") + (wanted < state.places.length ? " (the others have weight 0)" : "")) + ", " + (nowPart() && !slidPart() ? "now, " : "") + kindLabel(state.kindOfDay) + (state.activeDaypart >= 0 && (!nowPart() || slidPart()) ? ", " + inTime(nameInSentence(state.dayparts[state.activeDaypart].name)) : "") + (ticketText(state.ticketMode) + changesText(state.changeTime)).replaceAll(" · ", ", ");
  }
  // On a phone the open panel covers the legend: this line then is all that says what the map shows, the time filter too.
  writeText(line, text + (!busy && regionMap && filterWords() ? ", " + filterWords() : ""));
  bar.classList.toggle("busy", busy); bar.classList.toggle("unknown", busy && fraction === null);
  fill.style.width = fraction === null ? "" : Math.round(fraction * 100) + "%";
  document.body.dataset.busy = busy ? "yes" : "no";
  if (!loadingText) announceStatus(text, busy, heard);
  if (design) design.draw();
}

// The page's short forms as they should be heard: "← Kassel: 1 h 05" as "from Kassel: 1 hour 5 minutes".
function spokenText(text) {
  const plural = (count, word) => Number(count) + " " + word + (Number(count) === 1 ? "" : "s");
  return text.replace(/←\s*(from )?/g, "from ").replace(/→\s*(to )?/g, "to ").replace(/(\d+) h (\d\d)\b/g, (all, hours, minutes) => plural(hours, "hour") + (Number(minutes) ? " " + plural(minutes, "minute") : "")).replace(/(\d+) h\b/g, (all, hours) => plural(hours, "hour")).replace(/(\d+) min\b/g, (all, minutes) => plural(minutes, "minute")).replace(/\s*·\s*/g, ", ").replace(/Mon–Thu/g, "Monday to Thursday");
}
// The map in words, for whoever does not see it: what the colours in view show, in some sentences and two lists (mapinwords.js). Asked for by a button that only the keyboard
// and screen readers find; nothing is loaded or worked out before. From then on the text is written anew with every finished picture. One about places or hours that no longer hold goes at once.
const WORDS_CLOSE_KILOMETRES = 60;
let wordsAreWanted = false, wordsTimer = 0, wordsAbout = "", wordsAtOnce = false;
// In the new design there is no button: the text always stands right after the map, for screen readers. It is written while the browser has nothing else to do, or at once when reading comes to it,
// and never says itself. On a line that saves data it waits for the reading.
function setUpWords() { const box = element("mapWords"); element("map").after(box); box.tabIndex = -1; wordsAreWanted = true; box.addEventListener("focusin", () => { wordsAtOnce = true; if (!wordsAbout) renderWords(); }); renderWordsSoon(); }
const whenIdle = (act) => (globalThis.requestIdleCallback ? requestIdleCallback(act, { timeout: 10000 }) : setTimeout(act, 1500));
const wordsMark = () => [wantedJobs().map((job) => keyOf(job) + "*" + job.weight).join(), (shares || []).join(), acrossPlaces, here ? here.tile : ""].join("|");
function renderWordsSoon() {
  if (!wordsAreWanted) return; const box = element("mapWordsText"); clearTimeout(wordsTimer);
  if (!state.places.length) { wordsAbout = ""; writeText(box, "Choose a place first, by the search. Then the map is described here."); return; }
  if (placesAreApart()) { wordsAbout = ""; writeText(box, APART_TEXT); return; }
  if (wordsAbout !== wordsMark()) { wordsAbout = ""; writeText(box, "The description comes when the map is calculated."); }
  if (!design || wordsAtOnce) { wordsTimer = setTimeout(renderWords, 600); return; }
  if (navigator.connection && navigator.connection.saveData) return;
  const own = wordsTimer = setTimeout(() => whenIdle(() => { if (own === wordsTimer) renderWords(); }), 2000);
}
async function renderWords() {
  const isReady = () => regionMap.state.isDone && hasValues() && countedJobs.length === wantedJobs().length && !mapView.map.isMoving();
  if (!isReady()) return; const about = wordsMark(), box = element("mapWordsText");
  try {
    loadTowns(); const [{ describe }] = await Promise.all([import("./mapinwords.js"), townsLoading]); if (!towns) throw new Error("no towns"); if (about !== wordsMark() || !isReady()) return;
    // How far one gets is said from the middle of the places, as long as they lie close together.
    const points = countedJobs.map((job) => tiles.point(job.tile).map((degrees) => degrees / 1e7)), weights = countedJobs.reduce((sum, job) => sum + job.weight, 0), middle = [0, 1].map((axis) => points.reduce((sum, point, number) => sum + countedJobs[number].weight * point[axis], 0) / weights);
    const isClose = points.every((point) => Math.hypot(point[0] - middle[0], (point[1] - middle[1]) * Math.cos(middle[0] * Math.PI / 180)) * 111.2 <= WORDS_CLOSE_KILOMETRES);
    const said = describe({ each: regionMap.eachInView, box: mapView.box(0), middle: isClose ? middle : null, isOnePlace: countedJobs.length === 1, towns: towns.flat(), differenceTo: hereValue(), longest: settings.noConnectionMinutes });
    const names = countedJobs.length > settings.placesNamedPerTile ? "" : (example ? "Example place, until you choose your own: " : countedJobs.length === 1 ? "Your place: " : "Your places: ") + countedJobs.map((job) => nameText(nameOfJob(job))).join("; ") + ".", paragraph = (html) => "<p>" + html + "</p>";
    writeHtml(box, [markNames(escapeText(spokenText(legendTitleText) + ".")), names, ...said.sentences.map(escapeText)].filter(Boolean).map(paragraph).join("") + said.lists.map(({ heading, areNames, entries }) => paragraph(heading) + "<ul>" + entries.map(([name, time]) => "<li>" + (areNames ? nameText(name) : name) + ": " + time + "</li>").join("") + "</ul>").join(""));
    wordsAbout = about;
  } catch (error) { console.error(error); writeText(box, "The description could not be loaded." + (design ? "" : " Press the button again to try once more.")); }
}
// Walking the map by keyboard: a ring marks the middle, and after every step the time there is said and shown, then the place. With mouse or finger nothing changes.
const WALK_HELP = "Map. Arrow keys move, plus and minus zoom. The time at the middle is read out. Enter opens its card, H says how far it is from your first place.", WALK_PATIENCE = 60000;
let walkBox = null, walkRound = 0, walkZoom = null;
function setUpWalk() {
  const { map } = mapView, canvas = map.getCanvas(); let isWalking = false;
  walkBox = document.createElement("div"); walkBox.id = "walkBox"; walkBox.innerHTML = '<i aria-hidden="true"></i><span role="status"></span>'; walkBox.className = "isOff"; map.getContainer().append(walkBox);
  // Without the role "application" a screen reader keeps the arrow keys for itself.
  canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", WALK_HELP);
  const walk = (isOn) => { isWalking = isOn; walkBox.classList.toggle("isOff", !isOn); if (!isOn) { walkRound++; walkZoom = null; writeHtml(walkBox.lastElementChild, ""); } };
  canvas.addEventListener("blur", () => walk(false)); canvas.addEventListener("pointerdown", () => walk(false));
  canvas.addEventListener("keydown", (event) => {
    if (!tiles || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^(Arrow|[+=_-]$)/.test(event.key)) { if (!isWalking) { walk(true); walkZoom = map.getZoom(); } }
    else if (event.key === "Enter") { event.preventDefault(); const { lat, lng } = map.getCenter(); selectPoint(lat, lng, "", false); }
    else if (event.key.toLowerCase() === "h") { if (!isWalking) { walk(true); walkZoom = map.getZoom(); } tellMiddle(true); }
  });
  map.on("moveend", () => { if (isWalking && document.activeElement === canvas) tellMiddle(false); });
}
// Where the map is still being calculated it says so after two seconds, and the time as soon as it is there.
async function tellMiddle(withWay) {
  const round = ++walkRound, { map } = mapView, { lat, lng } = map.getCenter(), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)), line = walkBox.lastElementChild; let tile = -1, value = null;
  await pause(120);                                                             // steps in quick succession: only the last one is told
  for (let waited = 0; round === walkRound; waited += 150) {
    tile = tiles.isKnownAt(lat, lng) ? tiles.at(lat, lng) : -1; value = tile >= 0 && countedJobs.length ? valueAt(tile, true) ?? null : null;
    if (value !== null || (tiles.isKnownAt(lat, lng) && tile < 0) || !wantedJobs().length || waited > WALK_PATIENCE) break;
    if (waited === 2100) writeHtml(line, "Still calculating here");
    await pause(150);
  }
  if (round !== walkRound) return;
  hearTile(tile, element("map").clientWidth / 2, true);
  const name = tile >= 0 ? nameOfTile(tile) : "", time = tile < 0 ? "No travel times here: water, or outside this map" : !wantedJobs().length ? (showsStartMap() && spokenText(startMapLine(tile).replace(/<[^>]*>/g, "")).replace(/^./, (letter) => letter.toUpperCase())) || "No place chosen yet" : value === null ? "Not calculated here yet" : value !== value ? "More than 24 hours" : spokenText(minutesText(value));
  // After zooming the spot is the same; what is new is how far a step goes (100 pixels).
  let way = ""; const zoom = map.getZoom(), step = 100 * 78271.5 * Math.cos(lat * Math.PI / 180) / 2 ** zoom / 1000;
  if (walkZoom !== null && Math.abs(zoom - walkZoom) > 0.05) way = ". One step is now " + (step < 10 ? step.toFixed(1) : Math.round(step)) + " kilometres";
  walkZoom = zoom;
  if (withWay && state.places.length) {
    const [north, east] = tiles.point(state.places[0].tile).map((degrees) => degrees / 1e7), up = (lat - north) * 111.2, right = (lng - east) * 111.2 * Math.cos(lat * Math.PI / 180), distance = Math.round(Math.hypot(up, right));
    way += ". " + (distance < 1 ? "At " : distance + (distance === 1 ? " kilometre " : " kilometres ") + COMPASS[Math.round(Math.atan2(right, up) / (Math.PI / 4) + 8) % 8] + " of ") + (isCoordinates(state.places[0].name) ? "your first place" : nameText(state.places[0].name));
  }
  writeHtml(line, time + (name && !isCoordinates(name) ? ", " + (name.startsWith("Near ") ? "near " + nameText(name.slice(5)) : name) : "") + way);
}

// For screen readers: what has changed, once, not every step of a calculation.
let announced = "";
function announce(text) { if (text && text !== announced) { announced = text; writeText(element("announcer"), spokenText(text)); } }
function announceStatus(text, busy, heard) { announce(busy ? heard : text); }

function renderCalculations() {
  const { failure, searching, finished, searchMegabytes } = regionMap.state, note = element("failureNote"), list = element("calculationList");
  note.hidden = !failure; note.textContent = failure ? plainFailure(failure) + " " : "";
  if (failure) note.append(tryAgainButton());
  writeText(element("calculationNow"), searching && regionMap.searchesLeft() ? "Running: " + arrow(searching.job.direction) + " " + nameOfJob(searching.job) + ", " + kindLabel(searching.job.kindOfDay) + ticketText(searching.job.ticketMode) + changesText(searching.job.changes) + " · " + regionMap.state.waitingSearches + " waiting"
    : finished.length ? "" : "Nothing calculated yet. One search of the timetable covers one place, one direction, one kind of day and one of \"all connections\" or \"D-Ticket only\". The tiles are worked out from it as they come into view.");
  writeHtml(list, finished.map(({ job, seconds }) => "<div class=\"calculationRow\"><span>" + arrow(job.direction) + " " + nameText(nameOfJob(job)) + " · " + kindLabel(job.kindOfDay) + ticketText(job.ticketMode) + changesText(job.changes) + "</span><span class=\"seconds\">" + seconds.toFixed(1) + " s</span></div>").join(""));
  writeText(element("engineNote"), regionMap.isSearchReady() ? "The timetable search is ready" + (searchMegabytes ? ", " + Math.round(searchMegabytes) + " MB" : "") + ". It is released after a pause." : finished.length ? "The timetable has been released from memory; the results stay." : "");
}

// ---------------------------------------------------------------------------------------------------------------------
// Places

// Trial "level": until the first place of this visit the panel keeps back what does nothing yet: direction, day, hours, saving and clearing. Once shown, it stays.
const hasOwnPlaces = () => state.places.some((place) => place !== example);
let hadPlaces = false;
function renderLevel() {
  hadPlaces = hadPlaces || hasOwnPlaces(); document.body.classList.toggle("firstLevel", (trialChoice("level") === "first" || isTidy()) && !hadPlaces);
  document.body.classList.toggle("noPlaces", !state.places.length);          // direction, day, hours and "Show tiles" do nothing yet, so they stay away
  if (document.body.classList.contains("tidy") !== isTidy()) { document.body.classList.toggle("tidy", isTidy()); element("aboutFold").open = !isTidy(); }
}
// Trial "tidy": each thing where it is decided. The card of an added place closes once its map is there, the card says only what concerns this trip,
// "About" and the sources are behind one line, the panel starts with what already works, weights are asked for from the second place on.
const isTidy = () => trialChoice("tidy") === "on";
let closesWithTheMap = null;      // the place added last, until its map is there
function closeCardOfPlace() {
  if (!closesWithTheMap || !hasValues() || !regionMap.state.isDone || countedJobs.length < wantedJobs().length) return;
  const isStill = isTidy() && state.places.includes(closesWithTheMap) && state.selection && state.selection.tile === closesWithTheMap.tile; closesWithTheMap = null;
  if (isStill) { state.selection = null; renderSelection(); }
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
  if (design) { design.showSources(); return; }
  if (!isTidy()) { mapView.openCredits(); return; }
  element("panel").classList.remove("collapsed"); element("panelHeader").setAttribute("aria-expanded", "true"); element("aboutFold").open = true;
  element("creditsText").scrollIntoView({ block: "start" }); element("creditsText").focus({ preventScroll: true });
}
function renderPlaces() {
  renderLevel();
  renderTicketSwitch();
  const list = element("placesList"); list.textContent = "";
  state.places.forEach((place, index) => {
    if (place === example) return;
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
    if (state.places.length > 1) list.append(rangeRowOf(place, index));
  });
  renderPlaceRanges();
  const placeCount = wantedJobs().length;
  const manyNote = regionMap && placeCount > 1 && !isSeveralOn(placeCount) ? " With this many places a tile does not name the single ones, so they have no sliders of their own." + (placeCount >= settings.placesThatTakeAWhile ? " The first calculation takes a while; keep the page open." : "") : "";
  writeText(element("placesHint"), placesAreApart() ? APART_TEXT : hasOwnPlaces() ? "Places stay in this browser only." + manyNote
    : "Search above or tap the map to pick a tile, then add it as a place, or load a list. The map then shows for every tile the travel time to your places, or from them. New to a region? Enter its main station first. That one map shows which parts are well connected.");
  writeText(element("weightsHint"), "How many people, or how many trips, for each place? Only the ratio counts." + (state.places.length > 1 ? " Not sure someone will come? Give them 0.5." : ""));
  element("weightsHint").hidden = !hasOwnPlaces() || state.places.length < (isTidy() ? 2 : 1);
  const held = element("heldBackNote"); held.hidden = !heldBack || Boolean(design);
  renderAwayNote(); if (design) { design.placesDrawn(); if (state.places.length) designStands(); }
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
// The list the current places come from, also after places were added or removed: { own, name, tiles }, or null. Kept between visits only by the new design (listKept: until the lists are there).
let listInUse = null, listKept = null;
function followListInUse(current) {
  if (design && listKept && !current && !listInUse) { const list = (listKept.own ? state.ownLists : prestoredLists).find(({ name }) => name === listKept.name); if (list) { listInUse = { ...listKept, tiles: new Set(list.places.map((place) => place.identifierText)) }; listKept = null; } } else listKept = null;
  if (current) { const list = (current.own ? state.ownLists : prestoredLists)[current.index]; listInUse = { own: current.own, name: list.name, tiles: new Set(list.places.map((place) => place.identifierText)) }; }
  else if (listInUse && (!state.places.some((place) => listInUse.tiles.has(place.identifierText)) || (listInUse.own && !state.ownLists.some((list) => list.name === listInUse.name)))) listInUse = null;
}
function renderLists() {
  const select = element("listSelect"), current = currentList();
  followListInUse(current);
  select.textContent = "";
  const option = (parent, value, label) => { const item = document.createElement("option"); item.value = value; item.textContent = label; parent.append(item); };
  option(select, "", !current && listInUse ? "\u201c" + listInUse.name + "\u201d, changed" : "Load a list…");
  for (const [own, label, lists] of [[false, "Prestored", prestoredLists], [true, "Your lists (in this browser only)", state.ownLists]]) {
    if (!lists.length) continue;
    const group = document.createElement("optgroup"); group.label = label;
    lists.forEach((list, index) => option(group, (own ? "own-" : "prestored-") + index, list.name + " (" + list.places.length + ")"));
    select.append(group);
  }
  element("listLink").hidden = !(current && !current.own);
  followAddress();
  select.value = current ? (current.own ? "own-" : "prestored-") + current.index : "";
  element("listSave").disabled = !hasOwnPlaces(); element("placesClear").disabled = !hasOwnPlaces() && !state.awayPlaces.length;
  element("listRename").hidden = element("listDelete").hidden = !(current && current.own);
  // A loaded list is most often a group of people looking for a place to meet: they travel from their places to the tile.
  element("meetingHint").hidden = !(current && state.places.length > 1 && state.direction === "to");
  if (design && regionMap && legendTitleText) { renderLegend(); design.draw(); }      // both name the list
}
async function renderStoredNote() {
  const usage = await regionMap.usageOfKept().catch(() => null);
  if (design) { design.drawSaved(usage && usage.count, Boolean(usage)); return; }
  writeText(element("storedText"), !usage ? "This browser keeps no results between visits (its storage is switched off or not available)."
    : usage.count ? "Kept in this browser for your next visit: " + [[usage.count - usage.lists, "place"], [usage.lists, "long list"]].filter(([number]) => number).map(([number, what]) => number + " " + what + (number === 1 ? "" : "s")).join(" and ") + ", " + Math.max(1, Math.round(usage.bytes / 1e6)) + " MB. They never leave this device." : "Finished searches are kept in this browser for your next visit; none is kept yet.");
  element("storedDelete").hidden = !(usage && usage.count);
}
// ---------------------------------------------------------------------------------------------------------------------
// Direct links to the ready-made lists. The list and the view travel in the part of the address after "#", which the
// browser never sends to a server: #list=esn-east&direction=to&day=saturday&ticket=deutschlandticket&daypart=morning.
// "trip=longest" and "within=" and "over=" (minutes, the two handles of the slider "Show tiles") and "residents=" (from-to, the filter "Residents nearby") as well. Only "list" is needed; a part left out means the page's standard (from the places, weekday, all connections, whole day).

const linkNameFromListName = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
// The name a list has in links: the short one from settings.js if there is one, else its own name in small letters with hyphens.
function linkNameOf(list) {
  const short = Object.keys(settings.listLinkNames).find((linkName) => settings.listLinkNames[linkName] === list.name);
  return short || linkNameFromListName(list.name);
}
const listOfLinkName = (linkName) => prestoredLists.find((list) => linkNameOf(list) === linkName || linkNameFromListName(list.name) === linkName) || null;
// A daypart travels only when it is one of the page's standard ones, unchanged: its name then means the same hours to everyone.
function standardDaypartName(daypart) {
  const standard = daypart && usualDayparts().find((candidate) => candidate.name === daypart.name);
  return standard && standard.weight === daypart.weight && standard.hours.join() === daypart.hours.join() ? standard.name.toLowerCase() : "";
}
// Whether everybody gets the times shown now from a link: hours or weights the visitor has changed stay in this browser.
const hoursAreUsual = () => Boolean(whenAside) || (state.activeDaypart >= 0 ? Boolean(standardDaypartName(state.dayparts[state.activeDaypart])) : sameDayparts(state.dayparts.filter((daypart) => !daypart.isNow), DEFAULT_DAYPARTS));
// The address part for what is shown now: "#list=…" while a ready-made list is loaded unchanged, else "".
function linkFragment() {
  const current = tiles && prestoredLists.length ? currentList() : null;
  if (!current || current.own) return "";
  const parts = ["list=" + linkNameOf(prestoredLists[current.index])];
  if (state.direction !== DIRECTIONS[0].key) parts.push("direction=" + state.direction);
  const kindOfDay = setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode = setAside.ticketMode || state.ticketMode;
  if (kindOfDay !== KINDS_OF_DAY[0].key) parts.push("day=" + kindOfDay);
  if (ticketMode !== TICKET_MODES[0].key) parts.push("ticket=" + ticketMode);
  if ((setAside.changeTime || state.changeTime) !== CHANGE_TIMES[0].key) parts.push("changetime=" + (setAside.changeTime || state.changeTime));
  const part = state.dayparts[(beforeNow || state).activeDaypart], daypart = !whenAside && standardDaypartName(part);
  if (daypart) parts.push("daypart=" + daypart); if (whenAside && part && part.hours.length) parts.push((state.timeIs === "arriving" ? "arriving=" : "leaving=") + hoursInAddress(part.hours));
  // Only a measure that is shown here: with more places than the page takes apart, it shows the average whatever was chosen before.
  if ((!regionMap || isSeveralOn(wantedJobs().length)) && acrossPlaces === "longest") parts.push("trip=" + acrossPlaces);
  const within = state.filterMinutes; if (within) parts.push("within=" + within); if (state.filterFrom) parts.push("over=" + state.filterFrom); if (state.residentsFrom || state.residentsTo) parts.push("residents=" + (state.residentsFrom || "") + "-" + (state.residentsTo || "")); if (townsInForce() || nearInForce()) parts.push("size=" + (state.townFrom || "") + "-" + (state.townTo || "")); if (nearInForce()) parts.push("cityminutes=" + (state.nearFrom || "") + "-" + (state.nearTo || ""));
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
  const keys = countries ? countries.keys.slice().sort(byName) : [], note = clockNote;
  const groups = [1, -1].map((ahead) => { const names = keys.filter((key) => hoursAhead(key) === ahead); return names.length ? "in " + countryNames(names) + " clocks are an hour " + (ahead > 0 ? "ahead" : "behind") : ""; }).filter(Boolean);
  note.hidden = !groups.length;
  writeText(note, groups.length ? "All hours are Central European Time; " + groups.join(", ") + "." : "");
}
function renderCountries() { element("countriesSection").hidden = !countryIndex; renderClockNote(); renderCoverage(); renderAwayNote(); }
const nameWithCapital = (key) => (key === HOME_KEY ? "Germany" : countryNames([key]).replace(/^the /, "The "));
function renderCoverage() {
  const box = element("coverage"), all = countryIndex ? [HOME_KEY, ...Object.keys(countryIndex.countries).filter((key) => !closed.has(key))].sort((one, other) => nameWithCapital(one).replace(/^The /, "").localeCompare(nameWithCapital(other).replace(/^The /, ""), "en")) : [];
  writeText(element("countriesNote"), closedText()); box.hidden = !all.length;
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
// A visitor's own place without a stop near, in a country whose regional buses are missing everywhere (regional_buses_missing in
// countries.json, beside the country's notes). It lengthens every time on the map, so this goes before the gaps of the tapped tile.
const NO_STOP_NEAR_SECONDS = 1800;
function ownGapLineOf() {
  if (!countryIndex) return "";
  const isWithout = (job) => { const country = countryIndex.countries[keyOfTile(job.tile)]; return Boolean(country && country.regional_buses_missing) && regionMap.nearestWalkOf(keyOf(job)) >= NO_STOP_NEAR_SECONDS; };
  const names = [...new Set(countedJobs.filter(isWithout).map(nameOfJob))].map((name) => "<span translate=\"no\">" + escapeText(name) + "</span>"), last = names.length > 3 ? names.length - 2 + " more" : names.at(-1);
  if (!names.length) return "";
  const around = state.places.length === 1 ? "your place" : names.length === 1 ? names[0] : names.slice(0, names.length > 3 ? 2 : -1).join(", ") + " and " + last;
  return "Regional buses around " + around + " are missing on this map. Real trips can be much quicker.";
}
// The town of this tile, and those of the places that count.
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
const gapLineOf = (tile) => { if (ownGapLineOf()) return ownGapLineOf(); const key = keyOfTile(tile), own = townGapLineOf(tile); if (TOWNS_WITHOUT_BUSES[key]) return own; return (own && KNOWN_GAPS[key] ? own + "<br>" : own) + (KNOWN_GAPS[key] ? "<span class=\"quietText\">" + escapeText(nameWithCapital(key) + ": " + KNOWN_GAPS[key]) + "</span>" : ""); };
// Places that wait because they lie outside the countries of this map.
function renderAwayNote() {
  const count = state.awayPlaces.length; element("awayNote").hidden = !count || Boolean(design && state.places.length);      // there each stands in its own row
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
  placesAsked = ["three", "none"].find((one) => one === parts.get("places")) || null;
  try { kept = Object.assign({}, kept, JSON.parse(localStorage.getItem(TRIALS_KEPT) || "{}")); } catch (error) { /* no storage: what this page knows */ }
  trial.byHand = new Set(Array.isArray(kept.byHand) ? kept.byHand : trial.byHand);
  const named = parts.has("trials") ? TRIALS.filter((entry) => isTrialOption(entry, parts.get(entry.key))) : [];
  trial.choices = {}; trial.linked = [...parts.keys()].filter((key) => named.some((entry) => entry.key === key && parts.get(key) !== entry.default));
  // A link switches off what earlier links had switched on; what was chosen in the list of trials stays.
  for (const entry of TRIALS) trial.choices[entry.key] = named.includes(entry) ? parts.get(entry.key) : isTrialOption(entry, kept[entry.key]) && (!named.length || trial.byHand.has(entry.key)) ? kept[entry.key] : entry.default;
  trial.on = parts.has("trials") || trialsChosen().length > 0; trial.showsAtOnce = parts.has("trials") && parts.get("show") === "1";      // read here: the page soon writes its own address
  keepTrials(); showNight();
}
const trialsChosen = () => TRIALS.filter((entry) => trial.choices[entry.key] !== entry.default);
function keepTrials() {
  const chosen = Object.fromEntries(trialsChosen().map((entry) => [entry.key, trial.choices[entry.key]]));
  try { if (Object.keys(chosen).length) localStorage.setItem(TRIALS_KEPT, JSON.stringify({ ...chosen, byHand: [...trial.byHand] })); else localStorage.removeItem(TRIALS_KEPT); } catch (error) { /* no storage */ }
}
const trialChoice = (key) => trial.choices[key];
// The code of a trial comes when the trial is switched on: whoever has none switched on loads none of it. The card is drawn again when it is there.
let goAhead = () => {}, createAhead, averageWithFirst, whoComes, suitOf, suitLegend, togetherOf, togetherText, clockOfTrips, leaveByLine, endText, companyOf, companyText, neededPairs, waysOver, COMPANY_HUBS, LEAST_PEOPLE, commonWay, hubsBetween, isNearSpot, loadHubs, shareText, slowLine, slowMinutes, slowPartsOf, spentLines, spentMinutes, lastThereBy, secondsIn, sunAt, arriveClock, lastSameDay, leaveClock, overnightWords, goodFor, goodForWords, rarity, roundKilometres, unusualTime, usualWords, shortStretch, tripsThatCount, clockRow, CHOOSE_AN_HOUR, GUIDES, drawStrip, lackingFor, placesOfGuide;
const TRIAL_CODE = {
  guide: async () => { ({ GUIDES, drawStrip, lackingFor, placesOfGuide } = await import("./trialguide.js")); },
  leaveby: async () => { ({ leaveByLine } = await import("./arriveby.js")); }, share: async () => { ({ commonWay, hubsBetween, isNearSpot, loadHubs, shareText } = await import("./share.js")); },
  end: async () => { [{ endText }] = await Promise.all([import("./meetingend.js"), codeOf("share")]); },
  company: async () => { [{ companyOf, companyText, neededPairs, waysOver, HUBS: COMPANY_HUBS, LEAST_PEOPLE }] = await Promise.all([import("./company.js"), codeOf("share")]); },
  usual: async () => { ({ rarity, roundKilometres, unusualTime, usualWords } = await import("./usual.js")); }, slow: async () => { [{ slowLine, slowMinutes, slowPartsOf, spentLines, spentMinutes }] = await Promise.all([import("./slow.js"), codeOf("usual")]); },
  daylight: async () => { [{ lastThereBy, secondsIn, sunAt }] = await Promise.all([import("./daylight.js"), codeOf("overnight")]); }, overnight: async () => { ({ arriveClock, lastSameDay, leaveClock, overnightWords } = await import("./overnight.js")); },
  times: async () => { ({ shortStretch, tripsThatCount, clockRow, CHOOSE_AN_HOUR } = await import("./cardtimes.js")); },
  goodfor: async () => { ({ goodFor, goodForWords } = await import("./purpose.js")); },
  together: async () => { [{ togetherOf, togetherText }, { clockText: clockOfTrips }] = await Promise.all([import("./together.js"), import("./trips.js")]); },
  suits: async () => { ({ suitLegend, suitOf } = await import("./suits.js")); }, second: async () => { ({ averageWithFirst, whoComes } = await import("./second.js")); }, ahead: async () => { ({ createAhead } = await import("./ahead.js")); },
};
const codeAsked = {}, codeHere = new Set();
const codeOf = (key) => codeAsked[key] || (codeAsked[key] = (TRIAL_CODE[key] ? TRIAL_CODE[key]() : Promise.resolve()).then(() => { codeHere.add(key); }).catch((error) => { setTimeout(() => { delete codeAsked[key]; }, 30000); throw error; }));
function hasCode(key, then = renderSelection) { if (codeHere.has(key)) return true; if (!codeAsked[key]) codeOf(key).then(then, () => {}); return false; }
// Night colours, a part of the new design: dark panels and a dark map around the tiles while the device is set to dark (nightstyle.js, loaded only then). The tiles keep their colours.
const deviceIsDark = matchMedia("(prefers-color-scheme: dark)"); let nightColours = null, isNight = false, wantsDaylight = false;
async function showNight() {
  if (design && deviceIsDark.matches && !nightColours) try { nightColours = await import("./nightstyle.js"); } catch (error) { return; }      // without it the page stays light
  if (!wantsDaylight) { const isDark = Boolean(design && deviceIsDark.matches); document.documentElement.classList.toggle("night", isDark); setNight(isDark); }
}
function setNight(isDark) {
  isNight = isDark; if (mapView) mapView.setNight(isDark ? nightColours : null);
  if (setGreys() && regionMap) { showFilter(); drawHexagons(true); }
}
// What leaves the page is light at any hour: the picture and the sheet of paper show the map by day, which stands here for that moment.
async function byDaylight(act, isWholePage = false) {
  if (!isNight) return act();
  wantsDaylight = true; if (isWholePage) document.documentElement.classList.remove("night"); setNight(false);
  try { await mapView.whenDrawn(); return await act(); } finally { wantsDaylight = false; showNight(); }
}
const printPage = () => byDaylight(async () => { const read = new Promise((resolve) => { addEventListener("beforeprint", () => setTimeout(resolve, 500), { once: true }); setTimeout(resolve, 3000); }); print(); await read; }, true);
addEventListener("keydown", (event) => { if (isNight && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "p") { event.preventDefault(); printPage(); } });
deviceIsDark.addEventListener("change", showNight);
// The page may have written its own address over a pasted one before it hears of it (followAddress, while it still starts). What was pasted counts; this listener is the first.
addEventListener("hashchange", (event) => { const wanted = event.newURL ? new URL(event.newURL).hash : location.hash; if (wanted !== location.hash) history.replaceState(null, "", location.pathname + location.search + wanted); });
const trialFragmentPart = () => (trials ? trials.addressPart() : trial.on ? "trials=1" + trialsChosen().map((entry) => "&" + entry.key + "=" + trial.choices[entry.key]).join("") : "");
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
  renderTrials(); showNight(); showHearing(); if (changed.some((entry) => entry.key === "ahead")) goAhead();
  if (!changed.length) return;
  if (changed.some((entry) => entry.key === "when" || entry.key === "whenplace")) { settleWhen(); renderDayparts(); }
  renderLevel(); renderMarkers(); refreshValues(); renderSwitches(); renderLegend(); renderSelection();
}
function chooseTrials(choices) { for (const key of Object.keys(choices)) if (choices[key] === TRIALS.find((entry) => entry.key === key).default) trial.byHand.delete(key); else trial.byHand.add(key); const before = trial.choices; trial.choices = Object.assign({}, before, choices); trialsChanged(before); }
// The strip that says what a trial is and shows it (trialguide.js). Opened by a link with trials, or by "Show me" in their list.
let strip = null;                                        // { keys, at: which of them, isBusy }
let guideRun = null;
const isWide = () => !narrowScreen.matches;
function renderStrip() {
  renderHearSpots(); if (!element("trialStrip")) return;
  const entry = strip && TRIALS.find((one) => one.key === strip.keys[strip.at]); if (entry ? !hasCode("guide", renderStrip) : !codeHere.has("guide")) return;
  drawStrip(element("trialStrip"), entry ? { entry, number: strip.at + 1, count: strip.keys.length, lacking: lackingFor(entry.key, state.places.filter((place) => place !== example).length, !isWide()), isExample: Boolean(guided), isBusy: strip.isBusy, isChanged: Boolean(guided && guided.example && guided.example !== placesOnly()) } : null,
    { show: () => showGuide(entry.key), back: () => { endGuide(); renderStrip(); }, close: () => { endGuide(); strip = null; renderStrip(); try { sessionStorage.setItem(STRIP_CLOSED, location.hash); } catch (error) { /* no storage: it comes back */ } }, next: () => { const isShown = Boolean(guided); strip.at = (strip.at + 1) % strip.keys.length; if (isShown) showGuide(strip.keys[strip.at]); else renderStrip(); } });
}
// Closed in this tab, it does not come back when the page is only loaded again.
const STRIP_CLOSED = TRIALS_KEPT + "-closed", stripWasClosed = () => { try { return performance.getEntriesByType("navigation")[0].type === "reload" && sessionStorage.getItem(STRIP_CLOSED) === location.hash; } catch (error) { return false; } };
// A link with &show=1 presses "Show me" by itself.
function tellTrials() { if (guided) endGuide(); strip = trial.linked.length ? { keys: trial.linked, at: 0, isBusy: false } : null; renderStrip(); if (strip && trial.showsAtOnce) setTimeout(() => { if (strip && !strip.isBusy) showGuide(strip.keys[strip.at]); }); trial.showsAtOnce = false; if (design && placesAsked) showGuide("newdesign", placesAsked); }
function pointAt(selector) {
  for (const one of document.querySelectorAll(".pointedAt")) one.classList.remove("pointedAt");
  const target = selector && document.querySelector(selector); if (!target) return;
  if (element("selectionCard").contains(target)) { const card = element("selectionCard"), own = card.getBoundingClientRect(), { top, bottom } = target.getBoundingClientRect(), covered = card.classList.contains("isTight") ? 60 : 12; if (bottom > own.bottom - covered) card.scrollTop += Math.min(bottom - own.bottom + covered, top - own.top - element("selectionCard").querySelector(".selectionHead").offsetHeight - 16); }      // behind the edge of the card
  if (design) design.reveal(target); else if (element("panelBody").contains(target)) { if (element("panel").classList.contains("collapsed")) element("panelHeader").click(); target.scrollIntoView({ block: target.offsetHeight > 0.8 * element("panelBody").clientHeight ? "start" : "center" }); }
  target.classList.add("pointedAt");
}
// What an example or the visitor compared with or asked for does not reach into the next example.
function forgetQuestions() { here = firstPlace = null; wantsSuits = false; if (mapView) mapView.setHere(null); }
function endGuide() {
  guideRun = null; pointAt(""); if (strip) strip.isBusy = false; if (!guided) return;
  const { own, view } = guided; guided = null;
  endNow(); endWhen(); alone = null; forgetQuestions(); Object.assign(state, { places: [], awayPlaces: [], filterMinutes: 0, filterFrom: 0, residentsFrom: 0, residentsTo: 0, townFrom: 0, townTo: 0, nearFrom: 0, nearTo: 0, activeDaypart: -1, selection: null }); acrossPlaces = "average"; takeOwn(own, true);
  if (isWide() === false && !element("panel").classList.contains("collapsed")) element("panelHeader").click();
  renderDayparts(); renderSwitches(); placesChanged(); renderSelection(); mapView.map.jumpTo(view);
}
// Example places instead of the visitor's own, the trial switched on, and what is new outlined.
async function showGuide(key, asked = null) {
  if (!searchIsReady) return; const run = (guideRun = {}); try { await Promise.all([codeOf("guide"), codeOf(key)]); } catch (error) { showFinderNote("The example could not be loaded. Try again."); return; } if (guideRun !== run) return;
  const guide = asked === "none" ? { places: [] } : asked ? { places: GUIDES[key].places } : GUIDES[key], entry = TRIALS.find((one) => one.key === key), isOver = () => guideRun !== run, pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  if (!guide) return;
  if (!strip || !strip.keys.includes(key)) strip = { keys: [key], at: 0, isBusy: false };
  strip.isBusy = true; renderStrip(); showFinderNote("");
  if (trialChoice(key) === entry.default) chooseTrials({ [key]: entry.options.find((option) => option.key !== entry.default).key });
  const choose = ({ daypart, across, ...set } = {}) => { Object.assign(state, set); if (daypart) state.activeDaypart = state.dayparts.findIndex(({ name }) => name === daypart); if (across) acrossPlaces = across; };
  const finished = async () => { for (let turn = 0; turn < 300 && !isOver(); turn++) { await pause(200); if (!state.places.length || (countedJobs.length === state.places.length && regionMap.state.isDone && !refreshWaits)) return; } };
  try {
    // The ready-made lists come after the page: a link that shows the example at once is quicker than they are.
    if (guide.list && !listOfLinkName(guide.list)) { await loadPrestoredLists(); if (isOver()) return; }
    const list = guide.list && listOfLinkName(guide.list); if (guide.list && !list) throw new Error("There is no list " + guide.list);
    const examples = list ? list.places.map(({ identifierText, name }) => { const [latitude, longitude] = tiles.point(tiles.ofIdText(identifierText)); return { name, latitude: latitude / 1e7, longitude: longitude / 1e7 }; }) : placesOfGuide(guide);
    await tiles.bring(examples.map(({ latitude, longitude }) => [latitude, longitude])); if (isOver()) return;
    if (!guided) { const { map } = mapView; endNow(); guided = { own: ownNow(), view: { center: map.getCenter(), zoom: map.getZoom() } }; }
    endNow(); endWhen(); state.when = null; pointAt(""); alone = null; forgetQuestions(); state.selection = null; showsMore = false; acrossPlaces = "average";
    Object.assign(state, { awayPlaces: [], places: [], direction: "from", kindOfDay: KINDS_OF_DAY[0].key, ticketMode: TICKET_MODES[0].key, changeTime: CHANGE_TIMES[0].key, filterMinutes: 0, filterFrom: 0, residentsFrom: 0, residentsTo: 0, townFrom: 0, townTo: 0, nearFrom: 0, nearTo: 0, dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1 });
    if (!element("panel").classList.contains("collapsed") && !isWide()) element("panelHeader").click();
    if (guide.isAdded) { showAllCountries(); placesChanged(); const [one] = examples; if (await selectPoint(one.latitude, one.longitude, one.name, true) && !isOver()) { await pause(900); addSelectionAsPlace(); } }
    else state.places = examples.map(({ name, latitude, longitude }, number) => { const tile = tiles.at(latitude, longitude); return { identifierText: tiles.idText(tile), tile, name, weight: 1 }; });
    if (design) guided.example = placesOnly();
    choose(guide.set); settleWhen(); renderDayparts(); renderSwitches(); placesChanged(); renderSelection(); renderStrip();
    if (guide.centre) mapView.map.jumpTo({ center: guide.centre, zoom: guide.zoom }); else if (!examples.length) showAllCountries(); else if (!guide.isAdded) showPlaces(40, 0);
    await finished(); if (isOver()) return;
    // What compares with the view before needs that one finished and shown; if the map was still at work, once more from the start.
    for (let turn = 0; guide.then && turn < 3; turn++) {
      await pause(600); await finished(); choose(guide.then); renderDayparts(); switchesChanged(); await pause(300); await finished(); await pause(300); if (isOver()) return;
      if (!guide.point || element(guide.point.slice(1)).checkVisibility()) break;
      choose(guide.set); renderDayparts(); switchesChanged(); await pause(300); await finished(); if (isOver()) return;
    }
    if (guide.leaving) { setWhen({ hours: hoursOf(...guide.leaving) }); picker.open(true); await pause(300); await finished(); if (isOver()) return; }
    if (guide.slide) { slideTo(guide.slide); await pause(300); await finished(); if (isOver()) return; }
    for (const [longitude, latitude] of guide.tap || []) { if (await selectPoint(latitude, longitude, null, false) && state.selection) { state.selection.isTapped = true; state.selection.tappedAt = performance.now(); keepTappedInView(); } await finished(); await pause(1500); if (isOver()) return; showChosenSpot(); await pause(500); await finished(); if (isOver()) return; }
    await pause(400); if (!isOver() && guide.press && document.querySelector(guide.press)) { document.querySelector(guide.press).click(); await pause(1500); }
    for (let turn = 0; turn < 40 && !isOver() && state.selection && isCoordinates(element("selectionName").textContent); turn++) await pause(200);
    // What is worked out for the tapped spot alone (another day, the way back) stands there before the example counts as ready.
    for (let turn = 0; turn < 200 && !isOver() && guide.tap && guide.point && /calculating|Working out|follows? (when|in a)/.test(document.querySelector(guide.point)?.textContent || ""); turn++) await pause(200);
    if (!isOver()) pointAt(guide.point);
  } catch (error) { console.error(error); if (!isOver()) showFinderNote("The example could not be loaded. Try again."); } finally { if (!isOver() && strip) { strip.isBusy = false; renderStrip(); } }
}
function renderTrials() {
  const section = element("trialSection"), switches = element("trialSwitches");
  section.hidden = !trial.on || !TRIALS.length;
  switches.textContent = "";
  for (const entry of TRIALS.filter(({ isShown }) => !isShown)) {
    const label = document.createElement("div"), row = document.createElement("div"), look = document.createElement("div");
    label.className = "trialName"; label.textContent = entry.label; row.className = "segments"; row.dataset.trial = entry.key; row.setAttribute("role", "group"); row.setAttribute("aria-label", entry.label);
    look.className = "note"; look.textContent = entry.look || "";
    renderSwitch(row, entry.options, trial.choices[entry.key], (key) => { chooseTrials({ [entry.key]: key }); focusAgain(element("trialSwitches"), "[data-trial=" + entry.key + "] .on"); });
    const show = document.createElement("button"); show.type = "button"; show.className = "quiet trialShow"; show.textContent = "Show me"; show.setAttribute("aria-label", "Show me: " + entry.label); show.onclick = () => showGuide(entry.key);
    look.append(" ", show); switches.append(label, row, look);
  }
  element("trialReset").onclick = () => { endGuide(); strip = null; renderStrip(); chooseTrials(Object.fromEntries(TRIALS.map((entry) => [entry.key, entry.default]))); };
}
// Ideas on trial (trials.js), only on the trial page and only if one is registered. onTrial(key) is what the code of an idea asks: "off", or the key of the option that is on.
let trials = null;
const onTrial = (key) => (trials ? trials.choice(key) : "off");
function trialParts() {
  const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  const finished = async (isOver) => { for (let turn = 0; turn < 600 && !isOver(); turn++) { await pause(200); if (searchIsReady && !refreshWaits && (!state.places.length || countedJobs.length === state.places.length && regionMap.state.isDone)) return; } };
  const usual = () => { endNow(); endWhen(); state.when = null; alone = null; forgetQuestions(); showsMore = false; acrossPlaces = "average"; Object.assign(state, { places: [], awayPlaces: [], selection: null, filterMinutes: 0, filterFrom: 0, residentsFrom: 0, residentsTo: 0, activeDaypart: -1 }); };
  const drawAll = () => { settleWhen(); renderDayparts(); renderSwitches(); placesChanged(); renderSelection(); };
  return {
    storageKey: settings.storageKey + "-on-trial", isPhone: () => narrowScreen.matches, countPlaces: () => state.places.filter((place) => place !== example).length,
    // Before the page has calculated anything there is nothing to draw anew: what comes then asks onTrial by itself.
    changed() { followAddress(); if (!searchIsReady) return; renderMarkers(); refreshValues(); renderSwitches(); renderLegend(); renderSelection(); },
    // example: { places: [[name, latitude, longitude]], set (what is chosen, as in state), view: { center, zoom }, tap: [latitude, longitude], point: what is shown at the end }
    async showExample({ places = [], set = {}, view, tap, point }, isOver) {
      while (!searchIsReady && !isOver()) await pause(100);
      await tiles.bring(places.map(([, latitude, longitude]) => [latitude, longitude])); if (isOver()) return;
      if (!guided) guided = { own: ownNow(), view: { center: mapView.map.getCenter(), zoom: mapView.map.getZoom() } };
      usual(); Object.assign(state, { direction: "from", kindOfDay: KINDS_OF_DAY[0].key, ticketMode: TICKET_MODES[0].key, changeTime: CHANGE_TIMES[0].key, dayparts: structuredClone(DEFAULT_DAYPARTS) }, set);
      state.places = places.map(([name, latitude, longitude]) => { const tile = tiles.at(latitude, longitude); return { identifierText: tiles.idText(tile), tile, name, weight: 1 }; });
      drawAll(); if (view) mapView.map.jumpTo(view); else if (places.length) showPlaces(40, 0); else showAllCountries();
      await finished(isOver); if (isOver()) return;
      if (tap && (await selectPoint(...tap, null, false)) && !isOver() && state.selection) { state.selection.isTapped = true; state.selection.tappedAt = performance.now(); keepTappedInView(); await finished(isOver); }
      const target = !isOver() && point && document.querySelector(point); if (target && design) design.reveal(target);
    },
    endExample() { if (!guided) return; const { own, view } = guided; guided = null; usual(); takeOwn(own, true); drawAll(); mapView.map.jumpTo(view); },
  };
}
// "Show tiles" stands under the colours it belongs to. On phones the switches also come first, so that they can be reached while the map stays in view.
const narrowScreen = matchMedia("(max-width: 700px)");
function placePanelParts() {
  if (design) return;
  const show = element("showSection"), isNarrow = narrowScreen.matches;
  if (isNarrow !== (element("panelBody").firstElementChild === show)) { if (isNarrow) element("panelBody").prepend(show); else element("placesSection").after(show); }
}
const linkToShownList = () => location.origin + location.pathname + linkFragment();
// The address bar shows the link while a ready-made list is loaded unchanged, and loses it with the first edit.
let addressFollows = false;
let titleNow = ""; const PAGE_TITLE = "Travel Times";                        // not read from the page: a translating browser may have been there first
function followAddress() {
  if (!addressFollows) return;
  const listFragment = linkFragment(), current = listFragment ? currentList() : null, trialPart = trialFragmentPart();
  const fragment = trialPart ? (listFragment ? listFragment + "&" : "#") + trialPart : listFragment;
  const pageTitle = (current ? prestoredLists[current.index].name + " \u00b7 " : "") + PAGE_TITLE; if (pageTitle !== titleNow) document.title = titleNow = pageTitle;      // the tab names the ready-made list that is shown
  try { if (location.hash !== fragment) history.replaceState(null, "", location.pathname + location.search + fragment); } catch (error) { /* the address stays as it is */ }
}
const linkInAddress = () => { const linked = new URLSearchParams(location.hash.slice(1)); return linked.get("list") === null ? null : linked; };
// Opens the list an address names, with the view it names. An unknown name leaves everything as it is and says so.
function openLinkedList(linked) {
  const list = listOfLinkName(String(linked.get("list")).toLowerCase());
  if (!list) { showFinderNote("This link names a list this page does not have (“" + String(linked.get("list")).slice(0, 40) + "”). Choose one under " + (design ? "“Where from?”, “Lists”." : "“Load a list…”."), true); return false; }
  const isLoaded = listSignatureOf(list.places) === listSignatureOf(state.places);
  const isLost = !isLoaded && hasOwnPlaces() && !currentList(), before = isLost && design ? [placesInWords(), state.places, state.awayPlaces, listInUse] : null;
  if (isLost && !design && !confirm("This link opens “" + list.name + "” (" + list.places.length + " places). Replace your " + state.places.length + " current place" + (state.places.length === 1 ? "" : "s") + "? They are not saved as a list.")) {
    showFinderNote("The link was not opened; your places are as they were."); return false;
  }
  const chosen = (options, value) => (options.some((option) => option.key === value) ? value : options[0].key);
  endNow(); endWhen(); state.direction = chosen(DIRECTIONS, linked.get("direction")); takeChoice("kindOfDay", KINDS_OF_DAY, linked.get("day"), KINDS_OF_DAY[0].key); takeChoice("ticketMode", TICKET_MODES, linked.get("ticket"), TICKET_MODES[0].key); takeChoice("changeTime", CHANGE_TIMES, linked.get("changetime"), CHANGE_TIMES[0].key);
  const daypartName = String(linked.get("daypart") || "").toLowerCase();
  state.activeDaypart = daypartName ? state.dayparts.findIndex((daypart) => standardDaypartName(daypart) === daypartName) : -1;
  if (!isOwnAddress() && (daypartName && state.activeDaypart < 0 || !hoursAreUsual())) showFinderNote("You have changed the parts of the day, so your times can differ from those of the person who sent the link.", true);
  const isArriving = linked.has("arriving"), leaving = hoursFromAddress(linked.get(isArriving ? "arriving" : "leaving")); state.timeIs = isArriving && leaving ? "arriving" : "leaving"; state.when = leaving ? { hours: leaving } : state.activeDaypart >= 0 ? null : hoursAreUsual() ? null : state.when; settleWhen();
  // Whoever opens the link sees what the sender saw. A part left out means the page's standard, not what an earlier visit left behind.
  acrossPlaces = linked.get("trip") === "longest" ? "longest" : "average";
  const within = Math.round(Number(linked.get("within"))); state.filterMinutes = within > 0 && within <= 1440 ? within : 0;
  const over = Math.round(Number(linked.get("over"))); state.filterFrom = over > 0 && over < (state.filterMinutes || 1440) ? over : 0;
  const [fewest, most] = (/^(\d*)-(\d*)$/.exec(linked.get("residents") || "") || ["", "", ""]).slice(1).map(Number), isStep = (one) => residentsAround.steps.includes(one), isRange = !fewest || !most || fewest < most; state.residentsFrom = isRange && isStep(fewest) ? fewest : 0; state.residentsTo = isRange && isStep(most) ? most : 0;
  const [smallest, largest] = (/^(\d*)-(\d*)$/.exec(linked.get("size") || "") || ["", "", ""]).slice(1).map((one) => (townSizes.steps.includes(Number(one)) ? Number(one) : 0)), isSizes = !smallest || !largest || smallest < largest; state.townFrom = isSizes ? smallest : 0; state.townTo = isSizes ? largest : 0;
  takeNear(...(/^(\d*)-(\d*)$/.exec(linked.get("cityminutes") || "") || ["", "", ""]).slice(1).map(Number));
  if (!isLoaded) { state.awayPlaces = []; state.places = list.places.map((place) => ({ identifierText: place.identifierText, tile: tiles.ofIdText(place.identifierText), name: place.name, weight: place.weight, ...nearOf(place) })); state.selection = null; }
  if (before) {                                       // in the new design a way back instead of the question
    const [words, places, awayPlaces, used] = before, isOther = !element("finderNote").hidden && finderNoteText.startsWith("You have changed the parts"); undoable = listsAndPlaces();
    showFinderNote("Opened “" + shortListName(list.name) + "” instead of " + words + "." + (isOther ? " " + finderNoteText : ""), true, { label: "Undo", run: () => { undoable = null; showFinderNote(""); Object.assign(state, { places, awayPlaces }); listInUse = used; placesChanged(); } }); finderNoteTimer = setTimeout(() => { undoable = null; element("finderNote").hidden = true; }, 15000);
  }
  return true;
}
// "Copy as text": this spot as a message for a messenger: its name, a line for every place with its time as the card shows it, the average, and what
// the times are. The group knows whose place is whose; who copies it decides who gets it. House numbers are left out, "My location" becomes the town.
// The text is seen, and can be changed, before it is copied; nothing leaves the page by itself.
const viewToShare = () => kindLabel(state.kindOfDay) + ", " + (nowPart() ? nowPart().name : state.activeDaypart >= 0 ? state.dayparts[state.activeDaypart].name + (hoursAreOwn() ? ", " + (hoursInWords() || "own hours") : "") : hoursAreOwn() ? hoursInWords() || "own hours" : nightIsApart() ? "by day" : "day and night") + tripsMeant();
function textOfCard(tile) {
  const jobs = jobsAt(tile), value = valueAt(tile); if (!shares || isTheOnlyPlace(tile) || !jobs.length || jobs.length < wantedJobs().length || value === null || regionMap.isApartAt(tile)) return "";
  const own = placesAt(tile), lines = [own.length ? joinNames(own.map(sharedName)) : sharedName({ name: element("selectionName").textContent, tile, near: state.selection && state.selection.tile === tile ? state.selection.near : undefined })];
  const places = jobs.map((job) => placeOfJob(job) || job), names = namesForTitle(places.map(sharedName));
  if (jobs.length === 1) lines.push(names[0] + ": " + minutesText(value));
  else if (placeTimesReady()) {
    // The order of the card: longest first.
    const parts = partsThatCount(), each = jobs.map((job, index) => ({ name: names[index], weight: job.weight, minutes: regionMap.timeAt(keyOf(job), tile, parts) })), isEqual = new Set(each.map((one) => one.weight)).size === 1;
    each.sort((first, second) => (second.minutes === second.minutes ? second.minutes : Infinity) - (first.minutes === first.minutes ? first.minutes : Infinity) || 0);
    lines.push(...each.map((one) => one.name + ": " + minutesText(one.minutes)));
    if (each.every((one) => one.minutes === one.minutes)) lines.push((isEqual ? "Average: " : "Average, some count more: ") + minutesText(averageOf(each.map((one) => one.minutes), each.map((one) => one.weight))));
  } else lines.push((new Set(jobs.map((job) => job.weight)).size === 1 ? "Average" : "Average, some count more") + " of " + jobs.length + " places: " + minutesText(value));
  return [...lines, "Average times " + (state.direction === "to" ? "from there" : "to get there") + " by public transport, door to door, " + viewToShare()].join("\n");
}
let textFor = "";                                     // what the text in the open box was made for; what the visitor has changed in it stays until then
function renderText() {
  const button = element("textButton"), box = element("textBox"), selection = state.selection, text = selection && !isComparing() && !secondShown() ? textOfCard(selection.tile) : "";
  if (!box.hidden && text && !towns) townsToShare([...state.places, { name: element("selectionName").textContent }]);      // brings the card again when the towns are there
  button.hidden = !text; if (story) writeText(button, "Copy"); if (!text) { box.hidden = true; textFor = ""; }
  button.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden && textFor !== text) { textFor = text; element("textToCopy").value = text; element("textToCopy").rows = Math.min(12, text.split("\n").length + 2); }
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
// A place taken away by its cross can be brought back for a while, with its name, its weight and its number.
let undoable = null;                                 // what the places and lists were just after; any other change ends the offer
const listsAndPlaces = () => JSON.stringify([state.places.map(keptPlace), state.awayPlaces, state.ownLists]);
function removePlace(index) {
  const [place] = state.places.splice(index, 1);
  undoable = null; placesChanged();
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
// For the new design: no question before, but a way back after.
function removeAllPlaces() {
  const { places, awayPlaces, filterMinutes, filterFrom } = state, { length } = places; if (!length) return;
  undoable = null; Object.assign(state, { places: [], awayPlaces: [], filterMinutes: 0, filterFrom: 0 }); placesChanged(); undoable = listsAndPlaces();
  showFinderNote("Removed " + (length === 1 ? places[0].name : length + " places") + ".", true, { label: "Undo", run: () => { undoable = null; showFinderNote(""); Object.assign(state, { places, awayPlaces, filterMinutes, filterFrom }); placesChanged(); } });
  finderNoteTimer = setTimeout(() => { undoable = null; element("finderNote").hidden = true; }, 15000);
}
// For the new design (listpanel.js): what it shows of the lists and what it does with them. Instead of a question before there is a way back after, for 15 seconds.
function withUndo(text, act) {
  const { places, awayPlaces, filterMinutes, filterFrom } = state, before = { places, awayPlaces, filterMinutes, filterFrom, ownLists: [...state.ownLists] }, used = listInUse, shownAlone = alone;
  undoable = null; act(); undoable = listsAndPlaces();
  showFinderNote(text, true, { label: "Undo", run: () => { undoable = null; showFinderNote(""); Object.assign(state, before); listInUse = used; alone = shownAlone; placesChanged(); } });
  finderNoteTimer = setTimeout(() => { undoable = null; element("finderNote").hidden = true; }, 15000);
}
const placesInWords = () => (listInUse ? "your changed “" + shortListName(listInUse.name) + "”" : "your " + (state.places.length === 1 ? "place" : state.places.length + " places"));
const placesToSave = () => state.places.map((place) => ({ identifierText: place.identifierText, name: place.name, weight: place.weight, ...nearOf(place) }));
const sourceOfPlaces = () => (listInUse ? (listInUse.own ? state.ownLists : prestoredLists).find(({ name }) => name === listInUse.name) : null) || null;
const designLists = {
  now: () => { const current = example ? null : currentList(), shown = current ? { own: current.own, name: (current.own ? state.ownLists : prestoredLists)[current.index].name } : !example && listInUse && state.places.length ? { own: listInUse.own, name: listInUse.name } : null, rowOf = ({ name, places }) => ({ name, count: places.length }); return { own: state.ownLists.map(rowOf), made: prestoredLists.map(rowOf), current, inUse: shown, isChanged: Boolean(shown) && !current }; },
  short: shortListName, alone: placeAlone, say: (text) => showFinderNote(text),
  showAlone(place) { if (placeAlone() === place) return; alone = place; refreshValues(); renderLegend(); renderSelection(); design.draw(); },
  open(own, index) { const list = (own ? state.ownLists : prestoredLists)[index], isLost = hasOwnPlaces() && !currentList(); if (!list) return; if (isLost) withUndo("Opened “" + shortListName(list.name) + "” instead of " + placesInWords() + ".", () => loadList(list)); else loadList(list); },
  goBack() { const list = sourceOfPlaces(); if (list) withUndo("Back to “" + shortListName(list.name) + "”.", () => loadList(list)); },
  saveChanges() { const list = sourceOfPlaces(), at = state.ownLists.indexOf(list); if (at < 0) return; withUndo("Saved the changes in “" + shortListName(list.name) + "”.", () => { state.ownLists[at] = { name: list.name, places: placesToSave() }; persist(); renderLists(); }); design.draw(); },
  // Both say true when another list has that name, and change nothing then.
  save(name, replaces) { const at = state.ownLists.findIndex((list) => list.name === name); if (at >= 0 && !replaces) return true; const list = { name, places: placesToSave() }; if (at >= 0) state.ownLists[at] = list; else state.ownLists.push(list); persist(); renderLists(); design.draw(); return false; },
  rename(index, name) { const list = state.ownLists[index]; if (!list || state.ownLists.some((other) => other !== list && other.name === name)) return true; if (listInUse && listInUse.own && listInUse.name === list.name) listInUse = { ...listInUse, name }; list.name = name; persist(); renderLists(); design.draw(); return false; },
  remove(index) { withUndo("Deleted “" + shortListName(state.ownLists[index].name) + "”.", () => { state.ownLists = state.ownLists.filter((list, at) => at !== index); persist(); renderLists(); }); design.draw(); },
  // "ESN North without Kiel", else a name that is still free.
  proposedName() {
    const source = sourceOfPlaces(), free = (name) => { let next = name.slice(0, 56), number = 2; while (state.ownLists.some((list) => list.name === next)) next = name.slice(0, 56) + " " + number++; return next; }, names = state.places.map(({ name }) => String(name)); if (!source) return free(names.length <= 3 && names.join(", ").length <= 40 ? names.join(", ") : "My places");
    const before = source.places.map(({ name }) => String(name)), gone = before.filter((name) => !names.includes(name)), added = names.filter((name) => !before.includes(name)), short = shortListName(source.name).replace(/…$/, "");
    return free(gone.length === 1 && !added.length ? short + " without " + gone[0] : added.length === 1 && !gone.length ? short + " with " + added[0] : short + (gone.length || added.length ? " changed" : ""));
  },
};
function setUpLists() {
  const select = element("listSelect");
  select.onchange = () => {
    const [kind, index] = select.value.split("-"), list = (kind === "own" ? state.ownLists : prestoredLists)[Number(index)];
    if (!list) return;
    if (hasOwnPlaces() && !currentList() && !confirm("Replace the " + state.places.length + " current place" + (state.places.length === 1 ? "" : "s") + " with \u201c" + list.name + "\u201d (" + list.places.length + " places)? The current ones are not saved as a list.")) { renderLists(); return; }
    loadList(list);
  };
  element("listLink").onclick = copyLink;
  // An address typed or pasted into the open page.
  addEventListener("hashchange", () => { const linked = linkInAddress(); if (linked && openLinkedList(linked)) { switchesChanged(); renderDayparts(); placesChanged(); showPlaces(40, 0); } followAddress(); });
  const askName = (question, suggestion) => { const name = (prompt(question, suggestion) || "").trim().slice(0, 60); return name; };
  // Clearing asks first only when the places would be lost: several of them that are in no list.
  element("placesClear").onclick = () => {
    if (state.places.length > 1 && !currentList() && !confirm("Remove all " + state.places.length + " places?")) return;
    state.places = []; state.awayPlaces = []; state.filterMinutes = state.filterFrom = 0;
    placesChanged();
  };
  element("listSave").onclick = () => {
    const current = currentList(), name = askName("Save the current " + state.places.length + " places as a list. It is kept in this browser only.\nName of the list:", listInUse && listInUse.own ? listInUse.name : "");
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
// The badges of two places in one tile lie on each other: both name both.
const titleOfBadge = (place) => { const there = placesAt(place.tile); return there.length < 2 ? place.name : [place, ...there.filter((one) => one !== place)].map((one, number) => (number ? state.places.indexOf(one) + 1 + " \u00b7 " : "") + one.name).join(", "); };
function renderMarkers() {
  mapView.setPlaceMarkers(state.places.map((place, index) => ({ latitude: tiles.point(place.tile)[0] / 1e7, longitude: tiles.point(place.tile)[1] / 1e7, label: String(index + 1), title: titleOfBadge(place) })), "ring", "outline");
  mapView.setMarkerColour(settings.markerColour);
  mapView.setPlaceOutlines(state.places.map((place) => tiles.outline(place.tile)));
  renderStrip();
  document.body.style.setProperty("--tileStrength", settings.hexagonOpacity);
  renderOverview(); renderPlaceDots();
}
function placesChanged() { heldBack = false; if (example && !state.places.includes(example)) endExample(); persist(); renderPlaces(); if (trials) trials.draw(); else if (design && guided) renderStrip(); renderLists(); renderMarkers(); refreshAfterThisFrame(); outlinesOfPlaces().then(() => { renderPlaces(); renderSelection(); }).catch(() => { /* without outlines a place has no country */ }); }

// ---------------------------------------------------------------------------------------------------------------------
// Selecting a tile

// A main station is what a visitor means who taps on it, whatever stop leads the list of its tile: within STATION_REACH metres of the tap (without one, of the middle of the tile) the train
// station with the most trains gives the name, less so the farther it lies; one with few trains does not. The small lists of the search hold all that is needed.
const STATION_REACH = 300, STATION_TRAINS = 30, STATION_CELL = 1e5;      // metres, trains a weekday, 1e-7 degrees
let trainStations = null, trainStationsLoading = false; const stationsByCell = new Map(), stationNearTile = new Map();
function bringTrainStations() {
  if (trainStationsLoading) return; trainStationsLoading = true;
  loadTrainStations().then((list) => {
    for (let station = 0; station < list.count; station++) if (list.trains[station] >= 8 * Math.log2(STATION_TRAINS + 1)) {
      const cell = Math.floor(list.latitudeE7[station] / STATION_CELL) + "," + Math.floor(list.longitudeE7[station] / STATION_CELL); if (stationsByCell.has(cell)) stationsByCell.get(cell).push(station); else stationsByCell.set(cell, [station]);
    }
    trainStations = list; nameSelection(); renderSelection(); namePlaces();
  }).catch(() => { trainStationsLoading = false; /* the names of the stops stay; the next tap asks again */ });
}
function mainStationAt(tile, spot) {
  if (!trainStations) return "";
  const known = spot ? undefined : stationNearTile.get(tile); if (known !== undefined) return known;
  const [latitude, longitude] = spot ? [spot.latitude * 1e7, spot.longitude * 1e7] : tiles.point(tile), narrower = Math.cos(latitude / 1e7 * Math.PI / 180), row = Math.floor(latitude / STATION_CELL), column = Math.floor(longitude / STATION_CELL); let best = -1, most = 0;
  for (let north = -1; north <= 1; north++) for (let east = -1; east <= 1; east++) for (const station of stationsByCell.get((row + north) + "," + (column + east)) || []) {
    const metres = Math.hypot(trainStations.latitudeE7[station] - latitude, (trainStations.longitudeE7[station] - longitude) * narrower) * 0.01112, weight = 2 ** (trainStations.trains[station] / 8) / (1 + (metres / 120) ** 2);
    if (metres <= STATION_REACH && weight > most) { best = station; most = weight; }
  }
  const name = best < 0 ? "" : placeNameOf(trainStations, best); if (spot) return name;
  if (stationNearTile.size > 5000) stationNearTile.clear(); stationNearTile.set(tile, name); return name;
}
function nameOfTile(tile, spot) {
  const station = tiles.firstStation(tile), [latitude, longitude] = tiles.point(tile), name = mainStationAt(tile, spot) || tiles.stationName(tile);
  if (name) return "Near " + name;
  return stations && station >= 0 ? "Near " + placeNameOf(stations, station) : (latitude / 1e7).toFixed(4) + "° N, " + Math.abs(longitude / 1e7).toFixed(4) + (longitude < 0 ? "° W" : "° E");
}
// A place added before the names of the stations were there is called by its coordinates; it gets the name of its station when that is known.
const isCoordinates = (name) => /^\d+\.\d{4}° N, -?\d+\.\d{4}° [EW]$/.test(name);
function namePlaces() {
  let isChanged = false;
  const rename = (place, tile) => { if (!isCoordinates(place.name) || tile < 0) return; bringNameOf(tile); const station = stations ? tiles.firstStation(tile) : -1, name = mainStationAt(tile) || tiles.stationName(tile) || (station >= 0 ? placeNameOf(stations, station) : ""); if (name) { place.name = name.slice(0, 80); isChanged = true; } };
  for (const place of state.places) rename(place, place.tile);
  for (const list of state.ownLists) if (!list.isAway) for (const place of list.places) if (isCoordinates(place.name)) rename(place, tiles.ofIdText(place.identifierText));
  if (isChanged) { persist(); renderPlaces(); renderLists(); renderMarkers(); renderCalculations(); renderStatus(); renderLegend(); renderSelection(); }
}
const nameOfJob = (job) => { const place = placeOfJob(job); return place ? place.name : job.name; };
// In the narrow rows of the card the city goes without saying where all places share it: "Hauptbahnhof Nord", "Zaunerstraße", not three times "München, H…".
const rowNameOf = (job) => { const name = nameOfJob(job), city = /^[^,]+, (?=.)/.exec(name); return city && state.places.length > 1 && state.places.every((place) => place.name.startsWith(city[0])) ? name.slice(city[0].length) : name; };
// Trial "whereabouts": where a tile lies, seen from a known town. A city within 40 km goes first, else the nearest town; beyond 100 km nothing is said.
let towns = null, townsLoading = null;
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function loadTowns() {
  if (!townsLoading) townsLoading = largerTowns().then((list) => {
    towns = [list.filter((town) => town.isCity), list.filter((town) => !town.isCity)];
    renderSelection(); renderFront();
  }).catch(() => { townsLoading = null; });
}
function whereLineOf(tile) {
  if (!towns) { loadTowns(); return ""; }
  const [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7), narrower = Math.cos(latitude * Math.PI / 180);
  const [city, town] = towns.map((list) => { let best = { distance: Infinity }; for (const one of list) { const north = (latitude - one.latitude) * 111.2, east = (longitude - one.longitude) * 111.2 * narrower, distance = Math.hypot(north, east); if (distance < best.distance) best = { name: one.name, north, east, distance }; } return best; });
  const chosen = city.distance <= 40 || city.distance <= 3 * town.distance ? city : town;
  if (chosen.distance > 100) return "";
  if (chosen.distance < (chosen === city ? 8 : 3)) return "in or near " + chosen.name;
  return Math.round(chosen.distance) + " km " + COMPASS[Math.round(Math.atan2(chosen.east, chosen.north) / (Math.PI / 4) + 8) % 8] + " of " + chosen.name;
}
// The name of a chosen point comes with its tile and with the names of the stations.
function nameSelection() { const { selection } = state; if (selection && !selection.named) selection.name = nameOfTile(selection.tile, selection); }
// The small file of names of the tile's region is asked for by stationName; the names of all stations only where there is none.
function bringNameOf(tile) { if (tiles.stationName(tile) === undefined) loadStationNames(); }
// Without a place yet and far out, where a fingertip covers whole regions, a tap by finger comes closer instead of choosing a tile. A mouse has seen the tile before it clicks.
function comesCloser(latitude, longitude) {
  const zoom = mapView.map.getZoom();
  if (state.places.length) return false;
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
  selection.isFromMap = true; sawTimeOf(selection.tile); hearTile(selection.tile, mapView.map.project([longitude, latitude]).x, true);
  selection.isTapped = true; selection.tappedAt = performance.now(); keepTappedInView();
  for (const name of ["dragstart", "zoomstart"]) mapView.map.once(name, () => { selection.isTapped = false; });
}
async function selectPoint(latitude, longitude, name, moveMap) {
  const point = (latestPoint = {}), around = [[latitude, longitude]];
  if (!tiles.isKnownAt(latitude, longitude)) await tiles.bring(around);
  if (point !== latestPoint) return false;
  const tile = tiles.at(latitude, longitude);
  if (tile < 0) { showFinderNote("No travel times here: this spot is on water, or in an area this page has no timetables for."); return false; }
  state.selection = { tile, name: name || nameOfTile(tile, { latitude, longitude }), named: Boolean(name), latitude, longitude }; noteTapped(state.selection);
  if (moveMap) showTile(tile);
  showValues(true); bringNameOf(tile); bringTrainStations();
  loadOutlinesAt(countryIndex, around).then(() => { if (point === latestPoint) renderSelection(); }).catch(() => { /* the card then names no gaps */ });
  return true;
}
// The lines a tile shows: its value, then the places with their own times, as far as their results are in memory. With
// many places the selected tile (detailed) names only the three nearest and the three farthest, and a tile under the
// pointer just says how many places count. A long list keeps only its sums, so there the places are not named at all.
// Whether hours of the night (23 to 5) are among those that count now.
const nightCounts = () => Boolean(shares) && [23, 0, 1, 2, 3, 4].some((hour) => shares[hour] > 0);
const answersAtOnce = (tile) => !isComparing() && !regionMap.isApartAt(tile) && regionMap.wholeValueAt(tile) === null && regionMap.wholeValueAt(tile, "whole") !== null;
// orShown: the value of the large tile that is drawn there will do; it is called "about".
// No "average" of only some of the places, as it stands there for a moment after a tap on phones.
const isPartial = (tile) => placeTimesReady() && !isComparing() && valueAt(tile) !== null && regionMap.wholeValueAt(tile) === null && !regionMap.isApartAt(tile);
// Trial "times" (cardtimes.js): on the card, under each place, the clock times of the trip that counts for the hours in the trip picker. The average never waits for them.
let clockOpenAt = "";                                // the row whose further trips are shown: tile and place
const hoursThatCount = () => [...shares.keys()].filter((hour) => shares[hour] > 0);
const hasClockTimes = () => trialChoice("times") === "on" && hasCode("times") && Boolean(whenAside) && Boolean(shares) && !regionMap.isLong() && !isComparing() && !secondShown();
function clockRowOf(job, tile) {
  if (!hasClockTimes() || job.tile === tile) return ""; const stretch = shortStretch(hoursThatCount()); if (!stretch) return "";
  const key = keyOf(job), isFrom = job.direction === "from", there = clockShiftAt(job.tile), here = clockShiftAt(tile), place = tile + "/" + key, isKnown = regionMap.wholeValueAt(tile) !== null, trips = isKnown ? regionMap.tripsAt(key, tile) : null;
  return clockRow(trips && tripsThatCount(trips, stretch, { isArriving: isArriving(), isFrom, isLikeTomorrow: job.kindOfDay === "weekday" }), { key: place, start: isFrom ? there : here, end: isFrom ? here : there, isOpen: clockOpenAt === place, isArriving: isArriving(), minutesText, escapeText });
}
// isHeadOnly: without the places, which the card of the new design draws itself (storycard.js).
function valueLines(tile, detailed, orShown = !detailed, isHeadOnly = false) {
  const lines = [], value = detailed && !orShown && isPartial(tile) ? null : valueAt(tile, orShown);
  if (!hasValues()) return lines;
  if (isTheOnlyPlace(tile)) return ["This is your place. Tap anywhere else to see how long it takes " + (state.direction === "to" ? "from there." : "to get there.")];
  // What the visitor has tapped is already coloured, so the card can say that much at once, until the exact value is there.
  if (value === null) return detailed && !orShown && answersAtOnce(tile) ? valueLines(tile, true, "whole", isHeadOnly) : ["calculating…"];
  const counted = jobsAt(tile, orShown), many = counted.length > settings.placesNamedPerTile;
  // The number is a mean over many departures, not one journey: the card and the tooltip say so beside it.
  if (value !== value && regionMap.isApartAt(tile)) { lines.push("Not connected with " + (countedJobs.length > 1 ? "all your places" : "your place") + " yet."); return lines; }
  const main = detailed ? "<b class=\"mainTime\" style=\"--here:" + colourOnMap(value, tile, orShown, suitsShown() ? suitAt(tile, orShown) : NaN) + "\">" : "<b>";
  if (value !== value && tiles.hasNoStop(tile) && Number.isNaN(regionMap.finalValueAt(tile))) lines.push(main + "No stop within reach on foot.</b>");
  else if (secondShown()) return secondLines(tile, value, detailed, main, orShown);
  else lines.push((orShown && value === value && (orShown === "whole" || regionMap.isStandIn(tile)) ? "about " : "") + main + minutesText(value) + "</b>" + (value === value ? (longestShown() ? " for the longest trip, on average" : " on average") + (isHeadOnly && hoursInHead() ? hoursInHead() : nowPart() ? ", " + nowPart().name : hoursAreOwn() ? ", your own hours" : nightCounts() ? ", nights included" : nightIsApart() ? " by day" : "") : ""));
  if (isHeadOnly) return lines;
  if (differenceLine(tile, value)) lines.unshift(differenceLine(tile, value));
  if (placeTimesReady() && isSeveralOn(counted.length) && (!many || detailed)) {
    const fairness = fairnessAt(tile, counted, orShown), parts = partsThatCount(), each = counted.map((job) => ({ job, minutes: regionMap.timeAt(keyOf(job), tile, parts, orShown) }));
    // Compared, the places keep the order of the list, so that two cards can be read side by side.
    if (!isComparing()) each.sort((first, second) => (second.minutes === second.minutes ? second.minutes : Infinity) - (first.minutes === first.minutes ? first.minutes : Infinity) || 0);
    // Longest first, each with a bar in the colour of its time: who travels far is seen before it is read.
    const ranges = placeRangesInForce(), isLeftOut = (entry) => ranges.some((range) => range.key === keyOf(entry.job) && !passes(entry.minutes, range));
    const most = Math.max(1, ...each.map((entry) => entry.minutes || 0)), then = detailed ? timesBefore(tile) : null;
    return lines.concat("<span class=\"eachTime\">" + each.map((entry) => { const isKnown = entry.minutes === entry.minutes;
      const own = isComparing() && tile !== here.tile ? entry.minutes - regionMap.timeAt(keyOf(entry.job), here.tile, parts) : NaN;
      if (own === own) return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + "</span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span> <span class=\"eachDifference\">" + quickerOrSlower(own) + "</span>";
      if (then && then.has(entry.job) && isKnown) return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + (entry.job.weight !== 1 ? " · weight " + entry.job.weight : "") + "</span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span> <span class=\"eachDifference\">" + lessOrMore(Math.round(entry.minutes) - Math.round(then.get(entry.job))) + "</span>";
      return "<span class=\"eachName\" translate=\"no\">" + escapeText(rowNameOf(entry.job)) + (entry.job.weight !== 1 ? " · weight " + entry.job.weight : "") + "</span> <span class=\"eachBar\"><i style=\"width:" + (isKnown ? Math.max(2, 100 * entry.minutes / most) : 100).toFixed(0) + "%;background:" + (isLeftOut(entry) ? SHOWN_COLOURS[ALL_COLOURS.length] : !isKnown ? NO_CONNECTION_COLOUR : suitsShown() ? SUIT_COLOURS[suitNumberOf(keyOf(entry.job))][0] : colourOf(entry.minutes)) + "\"></i></span> <span class=\"eachMinutes\">" + minutesText(entry.minutes) + "</span>" + (detailed && isKnown ? clockRowOf(entry.job, tile) : ""); }).join(" ") + "</span>", fairness === fairness ? "Fairness <b>" + Math.round(fairness) + "%</b>" : NO_FAIRNESS);
  }
  const hours = many && !detailed ? null : counted.map((job) => regionMap.hoursAt(keyOf(job), tile, orShown));
  if (!hours || hours.some((hoursOfPlace) => !hoursOfPlace)) { if (counted.length > 1) lines.push("weighted mean over " + counted.length + " places"); return lines; }
  const entries = counted.map((job, index) => ({ job, minutes: minutesOfTile(hours[index], 0, shares) }));
  const line = (entry) => arrow(entry.job.direction) + " " + escapeText(nameOfJob(entry.job)) + ": " + minutesText(entry.minutes >= settings.noConnectionMinutes ? NaN : entry.minutes) + (counted.length > 1 && (!many || entry.job.weight !== 1) ? " · weight " + entry.job.weight : "") + (detailed && many && entry.minutes < settings.noConnectionMinutes ? clockRowOf(entry.job, tile) : "");
  if (!many) return lines.concat(entries.map(line));
  entries.sort((first, second) => first.minutes - second.minutes);
  return lines.concat("weighted mean over " + entries.length + " places", "<span class=\"quietText\">nearest</span>", entries.slice(0, 3).map(line), "<span class=\"quietText\">farthest</span>", entries.slice(-3).map(line)).flat();
}
// "leaving at 15:00", "there by 9:00": the hours chosen in the picker, for the card of the new design; "" for the usual ones.
function hoursInHead() {
  const hours = hoursThatCount(), all = stretchesOf(hours); if (!hours.length || sameHours(hours, START_HOURS) && !isArriving()) return "";
  if (all.length > 1) return ", in the chosen hours"; const [{ from, length }] = all, until = (from + length) % 24 + ":00"; if (length === 24) return ", day and night";
  return isArriving() ? ", there " + (length === 1 ? "by " + until : "between " + from + ":00 and " + until) : ", leaving " + (length === 1 ? "at " + from + ":00" : "from " + from + ":00 to " + until);
}
// The time without what passes before setting out, for whoever goes just in time for a departure. Whichever way the journeys go, that is at their start: at the place or in this tile.
function waitOf(tile) {
  const counted = jobsAt(tile), value = valueAt(tile); if (secondShown() || isArriving() || !shares || !(value > 0) || isComparing() || !counted.length || counted.length < wantedJobs().length) return NaN;      // by hour of arrival nobody waits before setting out
  const waits = counted.map((job) => { const seconds = regionMap.waitsAt(keyOf(job), tile); return seconds ? minutesOfTile(seconds, 0, shares) / 60 : NaN; });
  let wait = 0, all = 0;
  if (longestShown()) { const times = counted.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount())); wait = waits[times.indexOf(Math.max(...times))]; }
  else { counted.forEach((job, index) => { wait += job.weight * waits[index]; all += job.weight; }); wait /= all; }
  return wait;
}
function waitLineOf(tile) {
  const wait = waitOf(tile), value = valueAt(tile);
  const time = "about " + minutesText(value - wait), isGroup = jobsAt(tile).length > 1 && state.direction === "from";
  return wait >= 0.5 ? isGroup ? time + " if everyone checks the timetable" : "on average " + time + " if you check the timetable" : "";
}
// Behind "More": the time for each hour of leaving, once every place is in. "Longest trip" and "Fairness" are no time of one trip, so they have none.
function hoursChartOf(tile) {
  if (!showsMore || isArriving() || !shares || longestShown() || secondShown() || isComparing() || valueAt(tile) === null || valueAt(tile) !== valueAt(tile) || jobsAt(tile).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  const made = laterPart("day_hours", () => import("./day_hours.js")); if (!made) return "";
  const usual = hourShares(state.dayparts.filter((daypart) => !daypart.isNow), -1) || shares, hours = Array.from({ length: 24 }, (_, hour) => hour), isTo = state.direction === "to";
  const name = countedJobs.length === 1 ? nameOfJob(countedJobs[0]) : "";
  return made.hoursChart({ times: hours.map((hour) => regionMap.valueForShares(tile, Float64Array.from(hours, (other) => (other === hour ? 1 : 0)))), isUsual: hours.map((hour) => usual[hour] > 0), isShown: hours.map((hour) => shares[hour] > 0),
    shift: startShift(tile), trips: Math.min(...jobsAt(tile).map((job) => { const found = regionMap.tripsAt(keyOf(job), tile); return found ? found.trips.filter((leaves, at) => at % 2 === 0 && leaves >= 0 && leaves < 86400).length : NaN; })), start: isTo ? "here" : name && name.length <= 24 ? name : name ? "your place" : "your places", colourOf, noColour: NO_CONNECTION_COLOUR, minutesText, escapeText });
}
// Code that only the long card needs comes when it is wanted for the first time; the card is drawn again with it.
const laterParts = {};
function laterPart(name, load) {
  if (!(name in laterParts)) { laterParts[name] = null; load().then((part) => { laterParts[name] = part; renderSelection(); }).catch(() => { setTimeout(() => { delete laterParts[name]; }, 30000); }); }
  return laterParts[name];
}
// Behind "More": the rhythm and the last trip, lines made of the single trips of the tapped tile, with the clock of the place where one leaves or arrives. They stand at the end of
// the card, below the buttons, so that nothing moves when they come.
const clockShiftAt = (tile) => { const key = keyOfTile(tile); return key && key !== HOME_KEY ? hoursAhead(key) : 0; };
const WALK_INSTEAD_MINUTES = 60, LEAVE_BY_HOUR = 22;
// The last trip is looked at once more with 15 more minutes for each change: one more search for this spot (aside.js), and only for the place whose last trip is named. "there", "back": for
// which line ("leaveby": the trip that is still there by 22:00); the jobs wait here until renderBesideMap asks for them.
const carefulJobs = { there: null, back: null, leaveby: null }, viewNow = () => [state.direction, state.kindOfDay, state.ticketMode, state.changeTime].join();
function carefulTrips(line, job, tile) {
  if (job.changes === "longer") return null;
  const careful = { ...job, changes: "longer" }; careful.key = keyOf(careful); carefulJobs[line] = { tile, job: careful, view: viewNow() };
  return (regionMap.tripsAt(careful.key, tile) || {}).trips || null;
}
function tripLinesOf(tile) {
  carefulJobs.there = carefulJobs.leaveby = null;
  const counted = jobsAt(tile), isOnly = wantedJobs().length === 1;      // with several places everybody has minutes of their own
  const wantsLeaveBy = isOnCard("leaveby") && hasCode("leaveby") && state.direction === "from" && !placeAlone(), wantsMore = showsMore && counted.length <= settings.placesNamedPerTile;
  if (!(wantsMore || wantsLeaveBy) || secondShown() || !(valueAt(tile) > 0) || isComparing() || !counted.length || counted.length > settings.severalMostPlaces || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return [];
  const found = counted.map((job) => regionMap.tripsAt(keyOf(job), tile)), hours = counted.map((job) => regionMap.hoursAt(keyOf(job), tile)), make = laterPart("trips", () => import("./trips.js"));
  if (!make || found.some((one) => !one) || hours.some((one) => !one)) return [];
  const here = clockShiftAt(tile), places = counted.map((job, at) => { const there = clockShiftAt(job.tile); return { name: rowNameOf(job), trips: found[at].trips, directWalk: found[at].directWalk, isNear: Math.max(...hours[at]) <= WALK_INSTEAD_MINUTES, start: job.direction === "from" ? there : here, end: job.direction === "from" ? here : there, careful: (line = "there") => carefulTrips(line, job, tile) }; });
  const far = places.filter((place) => !place.isNear);          // where one is home within the hour at any time, no trip is the last
  const last = wantsMore && far.length ? make.lastTripLine(far, places.length > 1, state.direction, state.kindOfDay === "weekday") : "";
  return [wantsLeaveBy && far.length ? leaveByLine(places.map((place) => ({ ...place, careful: () => place.careful("leaveby") })), LEAVE_BY_HOUR, state.kindOfDay, kindLabel(state.kindOfDay)) : "", wantsMore && isOnly && !/^Only trip/.test(last) ? make.rhythmLine(places[0], state.direction === "to" ? "here" : places[0].name) : "", last].filter(Boolean);
}
function renderTripLines() {
  let box = document.getElementById("tripLines"); const lines = state.selection && hasValues() ? tripLinesOf(state.selection.tile) : [];
  if (!box) { if (!lines.length) return; box = document.createElement("div"); box.id = "tripLines"; box.className = "note"; element("selectionCard").append(box); }
  box.hidden = !lines.length; writeHtml(box, lines.map((text) => "<div>" + markNames(escapeText(text)) + "</div>").join(""));
  // The search with longer changes is asked for beside the map, which may have been drawn before this line was.
  if ([carefulJobs.there, carefulJobs.leaveby].some((one) => one && !regionMap.asideKeys().includes(one.job.key))) queueMicrotask(renderBesideMap);
}
function renderHours() {
  let box = document.getElementById("hoursBox"); const { selection } = state, chart = selection && hasValues() && !state.places.some((place) => place !== example && place.tile === selection.tile) ? hoursChartOf(selection.tile) : "";
  if (!box) { if (!chart) return; box = document.createElement("div"); box.id = "hoursBox"; box.className = "note"; element("selectionCard").append(box); }
  box.hidden = !chart; writeHtml(box, markNames(chart));
}
// Trial "slow" (slow.js): what the time is made of. For the longest trip only that one counts.
function slowOf(tile) {
  const counted = jobsAt(tile), value = valueAt(tile);
  if (trialChoice("slow") !== "on" || !hasCode("slow") || secondShown() || !shares || !(value > 0) || isComparing() || isTheOnlyPlace(tile) || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return null;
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
  if (trialChoice("usual") !== "on" || !hasCode("usual") || state.changeTime !== CHANGE_TIMES[0].key || !shares || isComparing() || state.kindOfDay !== "weekday" || state.ticketMode !== "all" || state.activeDaypart >= 0 || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return null;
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
const clocksOf = (job, tile) => (state.direction === "from" ? [job.tile, tile] : [tile, job.tile]).map(clockShiftAt);
// Trial "daylight" (daylight.js): until when one has to leave to be there before today's sunset, with five minutes in hand. With several places the one that has to leave first.
function daylightLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("daylight") !== "on" || !hasCode("daylight") || isComparing() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => {
    const walks = regionMap.endWalksAt(keyOf(job), tile), goal = state.direction === "from" ? tile : job.tile, key = keyOfTile(goal); if (!walks || !key) return null;
    const timeZone = key === HOME_KEY ? "Europe/Berlin" : countryIndex.countries[key].time_zone, [year, month, day] = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date()).split("-").map(Number), [latitude, longitude] = tiles.point(goal).map((one) => one / 1e7), sun = sunAt(year, month, day, latitude, longitude);
    if (typeof sun === "string") return { job, sun };
    const [leaveAhead, arriveAhead] = clocksOf(job, tile), sunset = (secondsIn(sun.down, timeZone) + 21 * 3600) % 86400 + 3 * 3600, last = lastThereBy(walks.trips, sunset - 3600 * arriveAhead - 300); return { job, sunset, leave: last && last.leave + 3600 * leaveAhead, arrive: last && last.arrive + 3600 * arriveAhead, isNear: walks.onFoot < 3600 || valueAt(tile) < 60 };
  });
  if (all.some((one) => !one || one.sun === "light" || one.isNear)) return NO_LINE;
  const { job, sun, sunset, leave, arrive } = all.sort((one, other) => (one.leave ?? -1) - (other.leave ?? -1))[0], exact = sunset && Math.floor(sunset / 3600) % 24 + ":" + String(Math.round(sunset % 3600 / 60)).padStart(2, "0");
  const words = sun === "dark" ? "the sun does not rise there these days" : leave === null ? "not there before sunset, " + exact + ", on the same day" : "there before sunset, " + exact + ", if you leave by " + leaveClock(leave) + " (arrives " + arriveClock(arrive) + ")";
  return { html: "<span class=\"quietText daylightLine\">" + (all.length === 1 || sun === "dark" ? words[0].toUpperCase() + words.slice(1) : (state.direction === "from" ? "From " : "To ") + "<span translate=\"no\">" + escapeText(shortNameOf(nameOfJob(job))) + "</span>: " + words) + "</span>", unusual: 0 };
}
// Trial "goodfor" (purpose.js): an evening, a day out, or better stay the night. With several places the one with the longest trip decides, because everybody has to get home.
function goodforLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("goodfor") !== "on" || !hasCode("goodfor") || isComparing() || isTheOnlyPlace(tile) || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => { const walks = regionMap.endWalksAt(keyOf(job), tile); return walks && goodFor(walks.trips, walks.onFoot, clocksOf(job, tile)[0]); }); if (all.some((one) => !one)) return NO_LINE;
  const order = ["evening", "day", "short", "night"], last = all.sort((one, other) => order.indexOf(other.kind) - order.indexOf(one.kind) || one.stay - other.stay)[0];
  return { html: "<span class=\"quietText goodforLine\">" + goodForWords(last) + (all.length > 1 && last.kind !== "night" ? ", for everyone" : "") + "</span>", unusual: 0, isNight: last.kind === "night" };
}
// Trial "overnight" (overnight.js): until when one has to leave to arrive the same day. With several places the one where it is over first.
function overnightLineOf(tile) {
  const counted = jobsAt(tile);
  if (trialChoice("overnight") !== "on" || !hasCode("overnight") || isComparing() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return NO_LINE;
  const all = counted.map((job) => { const walks = regionMap.endWalksAt(keyOf(job), tile); return walks && { job, found: lastSameDay(walks.trips, walks.onFoot, ...clocksOf(job, tile), state.direction === "from") }; }); if (all.some((one) => !one)) return NO_LINE;
  const first = all.filter((one) => one.found).sort((one, other) => one.found.leave - other.found.leave)[0], words = first ? overnightWords(first.found) : ""; if (!words) return NO_LINE;
  const name = "<span translate=\"no\">" + escapeText(shortNameOf(nameOfJob(first.job))) + "</span>";
  return { html: "<span class=\"quietText overnightLine\">" + (all.length === 1 ? words[0].toUpperCase() + words.slice(1) : (state.direction === "from" ? "From " : "To ") + name + ": " + words) + "</span>", unusual: 0.9 };      // it stands for one town in 8 to 170 only (measured in six countries)
}
// The lines of these trials as { key, html, unusual }: html is "" when there is nothing to say; unusual is 1 minus the share of the country's towns where such a line stands, for the rule that only the most
// unusual line stays on the card. What makes it slow counts either way, by waiting or by walking, hence twice.
function furtherLinesOf(tile) {
  if (secondShown()) return [];                                          // the number is an average with two meeting places, not a trip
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
  if (!isOnCard("without") || secondShown() || regionMap.isLong() || !shares || !(valueAt(tile) > 0) || isComparing() || isTheOnlyPlace(tile) || !jobsAt(tile).length || jobsAt(tile).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  if (!withoutFor) return "<button id=\"withoutButton\" class=\"spentButton\" type=\"button\"" + (isCalculated() && !isTracing() ? "" : " disabled") + ">What if a line didn’t run?</button>";
  if (!withoutFor.isDone) return "<span class=\"quietText\" role=\"status\">Searching without the line used most here" + (withoutFor.count > 1 ? ", place " + (withoutFor.place + 1) + " of " + withoutFor.count : "") + " … <span class=\"withoutShare\" aria-hidden=\"true\">" + Math.round(100 * withoutFor.share) + "%</span></span> <button id=\"withoutStop\" class=\"spentButton\" type=\"button\">Stop</button>";
  if (!withoutFor.found.some(({ lines }) => lines)) return "<span class=\"quietText\">This could not be worked out for this spot.</span>";
  return "<span class=\"withoutLines\">" + withoutFor.found.map(({ name, lines }) => (withoutFor.count > 1 ? "<b translate=\"no\">" + escapeText(name) + "</b><br>" : "") + (lines ? lines.map(escapeText).join("<br>") : "This could not be worked out.")).join("<br>") + "</span>";
}
// Long walks: says only what is unusual. In which parts of the day at least half of the quickest trips have a walk of an hour and a half or more between this
// tile and its station, and how long the most used of these walks is: a real one, no average. Parts with about the same walk stand together.
const LONG_WALK_SECONDS = 5400;
function longWalkLineOf(tile) {
  const counted = jobsAt(tile);
  if (isArriving() || !shares || !(valueAt(tile) > 0) || isComparing() || longestShown() || !counted.length || counted.length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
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
// What is different from the tile tapped before. This line says whether the average differs at all; beside each trip stands who
// travels less and who more (valueLines): two places of one colour can suit different people. null while there is nothing to set against.
function timesBefore(tile) {
  const before = tappedBefore;
  if (!before || !state.selection || state.selection.tile !== tile || before.tile === tile || isRoughTap(before) || isRoughTap(state.selection) || isComparing() || !placeTimesReady() || state.places.some((place) => place.tile === before.tile)) return null;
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
  const name = (tappedBefore.named ? tappedBefore.name : nameOfTile(tappedBefore.tile, tappedBefore)).replace(/^Near /, ""), isSameName = name === state.selection.name.replace(/^Near /, "");
  return "<span class=\"changesLine\">" + (isEqual ? "About equal to " : lessOrMore(difference) + " than ") + (isSameName ? "the spot before" : escapeText(name)) + ":</span>";
}
// The card says only what is unusual here; the rest stands behind "More": on a phone for this spot only, on a laptop until "Less" is pressed.
let showsMore = false, moreFor = -1;
// Trials that put something on the card: with more than two of them on, the first two stand there and the rest behind "More". The one the strip is about comes first.
const CARD_TRIALS = ["goodfor", "daylight", "overnight", "usual", "slow", "without", "leaveby", "share", "company", "end", "together"], MOST_ON_CARD = 2;
function cardTrialsOn() { const on = CARD_TRIALS.filter((key) => trialChoice(key) === "on"), first = strip && strip.keys[strip.at]; return on.includes(first) ? [first, ...on.filter((key) => key !== first)] : on; }
const isOnCard = (key) => { const at = cardTrialsOn().indexOf(key); return at >= 0 && (at < MOST_ON_CARD || showsMore); };
// "Hamburg has the longest trip at all good places": under the choice between the average and the longest trip, from three places on. Only when the times that are in memory anyway show
// it (regionMap.longestNearBest). It stays until the places or the view change, although the map may have left the area meanwhile.
let longestAtGood = { mark: "", movedAt: -1, name: "" };
function renderLongestAtGood() {
  let note = document.getElementById("longestAtGood");
  if (!note) { note = document.createElement("div"); note.id = "longestAtGood"; note.className = "note"; element("acrossSwitch").after(note); }
  const jobs = wantedJobs(), isAsked = jobs.length > 2 && placeTimesReady() && acrossPlaces === "average" && !secondShown() && !placesAreApart() && !placeAlone(), mark = isAsked ? JSON.stringify([jobs.map((job) => [keyOf(job), job.weight]), partsThatCount()]) : "";
  if (longestAtGood.mark !== mark) longestAtGood = { mark, movedAt: -1, name: "" };
  const { isDone, marks } = regionMap.state;
  if (isAsked && !longestAtGood.name && isDone && countedJobs.length === jobs.length && longestAtGood.movedAt !== marks.movedAt) {
    longestAtGood.movedAt = marks.movedAt;
    const points = jobs.map((job) => tiles.point(job.tile)).map(([north, east]) => [north / 1e7, east / 1e7]), norths = points.map(([north]) => north), easts = points.map(([, east]) => east), AROUND = 0.3;
    const key = regionMap.longestNearBest({ west: Math.min(...easts) - AROUND, east: Math.max(...easts) + AROUND, south: Math.min(...norths) - AROUND, north: Math.max(...norths) + AROUND }, settings.goodPlaceMinutes, settings.goodPlaceLead, partsThatCount());
    const job = key && jobs.find((one) => keyOf(one) === key); if (job) longestAtGood.name = shortNameOf(nameOfJob(job));
  }
  note.hidden = !longestAtGood.name; note.textContent = longestAtGood.name ? longestAtGood.name + " has the longest trip at all good places." : "";
}
// Clearly away from the tile's own time: by a part of it and by some minutes, or no connection at all where there is one otherwise.
const standsOut = (time, usual) => time !== time || (Math.abs(time - usual) > settings.unusualPart * usual && Math.abs(time - usual) >= settings.unusualMinutes);
// further: [{ key, html, unusual }], html "" when the line has nothing to say. unusual: from 0 (ordinary) to 1 (very rare), as 1 minus the share of tiles where such a line stands. The rarest one stays,
// if it is at least settings.unusualFrom; the others go behind "More", in the order given. Returns the html of both.
function sortedOut(further) {
  const said = further.filter((one) => one.html), kept = said.filter((one) => one.unusual >= settings.unusualFrom).sort((one, other) => other.unusual - one.unusual).slice(0, settings.mostUnusualLines);
  return { kept: kept.map((one) => one.html), rest: said.filter((one) => !kept.includes(one)).map((one) => one.html) };
}
// A line that only stands where something is out of the ordinary: the rarer the larger the part of the tile's own time it is about.
const rarityOf = (part) => settings.unusualFrom + (1 - settings.unusualFrom) * (part === Infinity ? 0.99 : part / (1 + part));
// How far the part of the day that stands out most is from the tile's own time, and how long the longest usual walk is, each as a part of that time.
function unusualPartOf(tile, orShown) {
  const usual = valueAt(tile, orShown), nightNames = nightsApart().map((daypart) => daypart.name);
  return Math.max(0, ...state.dayparts.map((daypart, index) => { const own = nightNames.includes(daypart.name) ? null : hourShares(state.dayparts, index), time = own ? regionMap.valueForShares(tile, own, orShown) : usual; return time !== time ? Infinity : Math.abs(time - usual) / usual; }));
}
function walkPartOf(tile) { const found = regionMap.endWalksAt(keyOf(jobsAt(tile)[0]), tile), long = found ? found.walks.filter((walk, entry) => walk >= LONG_WALK_SECONDS && found.counts.subarray(24 * entry, 24 * entry + 24).some(Boolean)) : []; return long.length ? Math.min(...long) / 60 / valueAt(tile) : 0; }
// The tile's time in each part of the day, once every place is in. onlyUnusual: those that stand out; the night never does, it is nearly always longer.
function daypartLineOf(tile, onlyUnusual = false, orShown = false) {
  if (longestShown() || secondShown() || state.activeDaypart >= 0 || valueAt(tile, orShown) === null || jobsAt(tile, orShown).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  if (tiles.hasNoStop(tile) && Number.isNaN(valueAt(tile, orShown))) return "";      // said once
  const nightNames = nightsApart().map((daypart) => daypart.name), parts = state.dayparts.map((daypart, index) => [daypart.name, !daypart.isWhole && hourShares(state.dayparts, index)]).filter(([, own]) => own).filter(([name, own]) => !onlyUnusual || (!nightNames.includes(name) && standsOut(regionMap.valueForShares(tile, own, orShown), valueAt(tile, orShown)))).map(([name, own]) => "<span class=\"daypartTime\">" + escapeText(name) + " <b>" + minutesText(regionMap.valueForShares(tile, own, orShown)) + "</b></span>");
  return parts.length > (onlyUnusual ? 0 : 1) ? "<span class=\"daypartTimes\">" + parts.join("") + "</span>" : "";
}
// "0 min to itself" says nothing: the tile of the only place is just named as that.
const isTheOnlyPlace = (tile) => state.places.length === 1 && state.places[0].tile === tile;
// Residents are counted in Germany and estimated elsewhere: an estimate says so and is rounded to two digits.
function residentsText(tile) {
  const residents = tiles.residents(tile);
  if (residents === null) return "";
  if (tiles.isHome(tile) || !residents) return residents.toLocaleString("en");
  const step = 10 ** Math.max(0, Math.floor(Math.log10(residents)) - 1);
  return "about " + (Math.round(residents / step) * step).toLocaleString("en");
}
// Spots the visitor marks to find them again, each with its time on the map. They are no places: they change no average.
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
// Zoomed out the page works out no fine tiles: those of the marks in view are asked for.
const marksInView = () => { if (!mapView) return []; const bounds = mapView.map.getBounds(); return keptMarks().filter((mark) => bounds.contains([mark.longitude, mark.latitude])).map((mark) => tiles.at(mark.latitude, mark.longitude)).filter((tile) => tile >= 0); };
const markAt = (tile) => keptMarks().findIndex((mark) => tiles.at(mark.latitude, mark.longitude) === tile);
// An own place keeps the name it was given.
const nameOfSelection = () => joinNames(placesAt(state.selection.tile).map((place) => place.name)) || state.selection.name;
function toggleMark() {
  const { tile } = state.selection, at = markAt(tile), [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7);
  if (at >= 0) marks.splice(at, 1); else marks.push({ latitude, longitude, name: nameOfSelection().slice(0, 80) });
  try { localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); } catch (error) { /* storage is switched off: they last until the page is closed */ }
  renderSelection();
}
function renderMarks() {
  if (!tiles || !mapView) return;
  const shown = keptMarks();
  mapView.setMarks(shown.map((mark) => { const tile = tiles.at(mark.latitude, mark.longitude), value = tile < 0 || !regionMap || !countedJobs.length ? NaN : regionMap.finalValueAt(tile) ?? NaN; return { ...mark, time: value === value ? minutesText(value) : "", colour: value === value ? colourOfValue(value) : "" }; }),
    (number) => { const mark = marks[number]; selectTapped(mark.latitude, mark.longitude); });
}
// Trial "legendmark": the field of the legend's scale that the tile under the mouse, or else the tapped one, belongs to is lifted out: how good is that time?
function markLegend(tile, orShown) {
  const scale = element("legendScale"), value = tile >= 0 && !isComparing() && !isTheOnlyPlace(tile) ? valueAt(tile, orShown) : null;
  let mark = scale.querySelector(".legendMark"); if (mark) mark.remove();
  if (trialChoice("legendmark") !== "on" || value === null || value !== value || regionMap.isApartAt(tile)) return;
  const field = scale.querySelectorAll(".legendBar span")[colourNumbersOf([value])[0]]; if (!field) return;
  const bar = field.parentElement, inside = field.getBoundingClientRect(), around = bar.parentElement.getBoundingClientRect();
  mark = document.createElement("div"); mark.className = "legendMark"; mark.setAttribute("aria-hidden", "true");
  mark.style.cssText = "left:" + (inside.left - around.left - 2) + "px;top:" + (inside.top - around.top - 3) + "px;width:" + (inside.width + 4) + "px;height:" + (inside.height + 6) + "px;background:" + field.style.background;
  bar.parentElement.append(mark);
}
// The Back key of an Android phone, or Esc, closes what is open instead of leaving the map. The browser has this built in ("CloseWatcher"); where it is missing (Safari) nothing changes. The address and the steps back stay as they are.
let closer = null;
const openLayer = () => document.querySelector("#toScale, #twoAxes");
function watchClosing() {
  if (!("CloseWatcher" in window)) return;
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
  if (selection && !selection.named && isCoordinates(selection.name)) nameSelection();      // tapped before the walks were there: only they tell which stop's name to ask for
  if (card.hidden !== !selection) { card.hidden = !selection; if (!hasSeenTime) renderStatus(); }
 
  if (example && selection) showFinderNote("");      // the visitor goes on by themselves
  if (!mapView) return;
  dropSpent(); dropWithout();
  renderBesideMap();
  renderPlaceDots();
  if (!selection) { mapView.setSelection(null); markLegend(-1); aroundFor = -1; drawAround(null); return; }
  mapView.setSelection(tiles.outline(selection.tile));
  markLegend(selection.tile); if (selection.isFromMap) sawTimeOf(selection.tile);
  if (selection.tile !== moreFor) { moreFor = selection.tile; card.scrollTop = 0; if (narrowScreen.matches) showsMore = false; }
  const placeNumber = state.places.findIndex((place) => place !== example && place.tile === selection.tile), numbers = placesAt(selection.tile).map((place) => state.places.indexOf(place) + 1), inList = "Place" + (numbers.length > 1 ? "s " : " ") + joinNames(numbers) + " of your list";
  element("selectionName").textContent = nameOfSelection();
  if (story) { renderStoryCard(selection, placeNumber, inList); return; }
  const isAbout = hasValues() && answersAtOnce(selection.tile), startLine = showsStartMap() ? startMapLine(selection.tile, true) : "", lines = startLine ? [startLine] : valueLines(selection.tile, true); element("selectionValues").classList.toggle("isAbout", isAbout);
  const dayparts = placeNumber < 0 && lines.length && !isComparing() ? daypartLineOf(selection.tile, false, isAbout && "whole") : "", wait = waitLineOf(selection.tile) ? "<span class=\"quietText\">" + waitLineOf(selection.tile) + "</span>" : "", isShort = lines.length > 0, walk = placeNumber < 0 && longWalkLineOf(selection.tile) ? "<span class=\"quietText\">" + escapeText(longWalkLineOf(selection.tile)) + "</span>" : "";
  const changes = lines.length ? changesLineOf(selection.tile) : "";      // the heading of the "less" and "more" beside the places, so it stands right above them
  const residents = tiles.residents(selection.tile) && !isTidy() ? [residentsText(selection.tile) + " residents in this tile"] : [], gap = gapLineOf(selection.tile) ? [gapLineOf(selection.tile)] : [];
  // The lines of these trials: the first two trials stand on the card whatever they say; of the others only what hardly another town of the country has comes forward, the rarest first.
  const own = lines.length ? furtherLinesOf(selection.tile).filter(({ html }) => html) : [], onCard = own.filter(({ key }) => isOnCard(key)).map(({ html }) => html), behind = own.filter(({ key }) => !isOnCard(key)).sort((one, other) => other.unusual - one.unusual).map(({ key, html, unusual }) => ({ key, html, unusual: unusual >= settings.rareLine ? Math.max(unusual, settings.unusualFrom) : 0 }));
  if (lines.length && isOnCard("slow") && slowOf(selection.tile)) { const spent = spentHtmlOf(selection.tile); if (spent.includes("spentParts")) onCard.splice(onCard.findIndex((html) => html.includes("slowLine")), 1); onCard.push(spent); }
  const without = lines.length ? withoutHtmlOf(selection.tile) : ""; if (without) onCard.push(without);
  let hasMore = false;
  if (isShort) {
    if (wantedJobs().length === 1 && lines.length > 1 && !isComparing()) lines.pop();      // the only place and the same time once more
    // Whoever knows a trip takes the average for a mistake, unless the card says how much of it is waiting at the start. With several places nobody has a trip to compare.
    const start = wantedJobs().length === 1 && !lines[0].startsWith("This is") ? waitOf(selection.tile) : NaN;
    const night = isTheOnlyPlace(selection.tile) ? "" : nightLineOf(selection.tile), unusual = dayparts && daypartLineOf(selection.tile, true, isAbout && "whole"), { kept, rest } = sortedOut([{ key: "daypart", html: unusual, unusual: unusual ? rarityOf(unusualPartOf(selection.tile, isAbout && "whole")) : 0 }, { key: "walk", html: walk, unusual: walk ? rarityOf(walkPartOf(selection.tile)) : 0 }, ...behind, { key: "wait", html: start >= 0.5 ? "" : wait, unusual: 0 }, { key: "night", html: night, unusual: 0 }, { key: "residents", html: residents[0], unusual: 0 }, { key: "gap", html: gap[0], unusual: Boolean(townGapLineOf(selection.tile)) ? 1 : 0 }]);      // that the time itself may be wrong comes before all else
    // Behind "More" the parts of the day stand together, also the one that stood out.
    const further = [dayparts, ...rest, start >= 0.5 ? "<span class=\"quietText\">Try a trip you know: the map says a little more, because it counts the wait for the next departure.</span>" : ""].filter(Boolean); hasMore = further.length > 0;
    if (showsMore && dayparts) kept.splice(kept.indexOf(unusual), unusual ? 1 : 0);
    if (start >= 0.5) lines[0] += "<span class=\"startWait\">, " + minutesText(start) + " of it waiting<span> to depart</span></span>";
    // The room for the times of the places is kept from the start: nothing slides when they arrive.
    if (placeTimesReady() && !isComparing() && !secondShown() && !isTheOnlyPlace(selection.tile) && !regionMap.isApartAt(selection.tile) && !lines.some((line) => line.includes("eachTime"))) lines.push("<span class=\"eachTime isComing\" aria-hidden=\"true\">" + wantedJobs().map((job) => "<span class=\"eachName\" translate=\"no\">" + escapeText(nameOfJob(job)) + "</span> <span class=\"eachBar\"></span> <span class=\"eachMinutes\">&nbsp;</span>" + clockRowOf(job, selection.tile)).join(" ") + "</span>");
    if (hasClockTimes() && !isTheOnlyPlace(selection.tile) && wantedJobs().length) {
      const [only, ...others] = wantedJobs(), value = valueAt(selection.tile);
      if (!shortStretch(hoursThatCount())) lines.push("<span class=\"quietText clockHint\">" + CHOOSE_AN_HOUR + "</span>"); else if (!others.length && !(value !== value)) lines.push(clockRowOf(only, selection.tile));
    }
    lines[0] += kept.map((one) => (one.startsWith("<span class=\"daypartTimes") ? "" : "<br>") + one).join(""); if (changes) lines.splice(1, 0, changes); lines.push(...onCard); if (showsMore) lines.push(...further);
  } else lines.push(...residents, ...gap);
  const cityLine = lines.length && (townLineOf(selection.tile) || nearLineOf(selection.tile)); if (cityLine) lines.push("<span class=\"quietText\">" + cityLine + "</span>");
  element("selectionCard").classList.toggle("showsLess", isShort && !showsMore); if (hasValues() && (isShort || cardTrialsOn().length > MOST_ON_CARD) || design && plannedPlaces().length) hasMore = true;
  const more = element("moreButton"); more.hidden = !hasMore; writeText(more, showsMore ? "Less" : "More"); more.setAttribute("aria-expanded", String(showsMore));
  const markButton = element("markButton"), isMarked = markAt(selection.tile) >= 0;
  markButton.hidden = !isMarked && (placeNumber >= 0 || !state.places.length); writeText(markButton, isMarked ? "★ Marked · remove" : "☆ Mark this spot");
  const whereabouts = whereLineOf(selection.tile);
  if (whereabouts) lines.unshift("<span id=\"selectionWhere\" class=\"quietText\">" + whereabouts.replace(/^(in or near |\d+ km \S+ of )?(.*)$/, (all, before = "", town) => before + nameText(town)) + "</span>");
  if (isTidy() && selection.detail && !state.places.length && !whereabouts) lines.unshift("<span class=\"quietText\">" + escapeText(selection.detail[0].toUpperCase() + selection.detail.slice(1)) + "</span>");      // the city that was searched: what and where it is
  if (isTidy() && placeNumber >= 0 && state.places.length > 1) lines.push("<span class=\"quietText\">" + inList + "</span>");
  if (selection.announcedTile !== selection.tile) element("selectionValues").replaceChildren();      // read out below: it has to be the text as written
  const isNew = writeHtml(element("selectionValues"), markNames(lines.join("<br>")));
  // Narrow phones: the waiting stays in the line of the time, in fewer words if need be.
  const waitText = isNew && element("selectionValues").querySelector(".startWait"), isBroken = () => { const rows = [...waitText.getClientRects()].map((one) => one.top); return rows.length > 0 && Math.max(...rows) - Math.min(...rows) > 4; };
  if (waitText && isBroken()) { waitText.lastElementChild.remove(); if (isBroken()) waitText.textContent = waitText.textContent.replace(" of it waiting", " waiting"); if (isBroken()) { waitText.textContent = waitText.textContent.slice(2); waitText.style.display = "block"; } }
  if (selection.announcedTile !== selection.tile) { selection.announcedTile = selection.tile; element("side").scrollTop = 0; announce(element("selectionName").textContent + ". " + element("selectionValues").innerText.replace(/\n+/g, ". ")); }
  const button = element("addPlaceButton");
  button.hidden = isTidy() && placeNumber >= 0; button.disabled = placeNumber >= 0; writeText(button, placeNumber >= 0 ? inList : (state.places.length && !example) || startLine ? "＋ Add as place" : state.direction === "to" ? "Show travel times to here" : "Show travel times from here");
  const compare = element("compareButton"), value = valueAt(selection.tile) ?? NaN, isComing = isShort && hasValues() && (valueAt(selection.tile) === null || isPartial(selection.tile));
  compare.disabled = isComing; compare.hidden = suitsShown() || secondShown() || (value !== value && !isComing) || Boolean(here && here.tile === selection.tile) || (placeNumber >= 0 && countedJobs.length < 2); writeText(compare, here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON);
  renderText(); renderAround(); renderPlanner(); renderHours(); renderTripLines(); renderSecond(); fitCard();
  // The box beside the mouse stands on the same tile: it says the same as the card.
  if (tooltipAt && !element("tooltip").hidden && tiles.at(tooltipAt[0], tooltipAt[1]) === selection.tile) showTooltip(...tooltipAt);
  keepTappedInView();
}
// The card in the new design (storycard.js): the head and the notes come from here, the rows and what stands behind "More" from there.
function storyParts() {
  return { element, state, regionMap: () => regionMap, tile: () => (state.selection ? state.selection.tile : -1), shares: () => shares, isArriving, isLongest: longestShown, jobs: (tile) => jobsAt(tile), keyOf, nameOf: rowNameOf, shortNameOf, shiftAt: clockShiftAt, valueAt: (tile) => valueAt(tile), waitAt: waitOf, mostNamed: () => (narrowScreen.matches ? settings.placesNamedPerTile : settings.severalMostPlaces), stopName: (station) => tiles.stopName(station), again: () => renderSelection(),
    canTell: (tile) => hasValues() && !isTheOnlyPlace(tile) && valueAt(tile) > 0 && !isPartial(tile) && !regionMap.isApartAt(tile) && jobsAt(tile).length > 0 && jobsAt(tile).length === wantedJobs().length };
}
function renderStoryCard(selection, placeNumber, inList) {
  const { tile } = selection, startLine = showsStartMap() ? startMapLine(tile, true) : "", isAbout = hasValues() && answersAtOnce(tile), canTell = !startLine && storyPage.canTell(tile), isOpen = showsMore && canTell;
  const lines = startLine ? [startLine] : valueLines(tile, true, false, true), whereabouts = whereLineOf(tile), short = canTell ? story.short() : "", walk = canTell && placeNumber < 0 && walkPartOf(tile) && !isOpen ? longWalkLineOf(tile) : "";
  const changes = canTell ? changesLineOf(tile).replace(/:<\/span>$/, "</span>") : ""; if (changes) lines.push(changes);      // no places with their own differences follow it here
  if (short) lines.push(short); if (walk) lines.push("<span class=\"quietText\">" + escapeText(walk) + "</span>"); if (gapLineOf(tile)) lines.push(gapLineOf(tile));
  if (whereabouts) lines.unshift("<span id=\"selectionWhere\" class=\"quietText\">" + whereabouts.replace(/^(in or near |\d+ km \S+ of )?(.*)$/, (all, before = "", town) => before + nameText(town)) + "</span>");
  else if (selection.detail && !state.places.length) lines.unshift("<span class=\"quietText\">" + escapeText(selection.detail[0].toUpperCase() + selection.detail.slice(1)) + "</span>");
  if (selection.announcedTile !== tile) element("selectionValues").replaceChildren();
  element("selectionValues").classList.toggle("isAbout", isAbout); element("selectionCard").classList.toggle("showsLess", !isOpen); writeHtml(element("selectionValues"), markNames(lines.join("<br>")));
  const more = element("moreButton"); more.hidden = !(canTell || hasValues() && (valueAt(tile) === null || isPartial(tile)) && !isTheOnlyPlace(tile)); more.disabled = !canTell; writeText(more, showsMore ? "Less" : "More"); more.setAttribute("aria-expanded", String(isOpen));
  const markButton = element("markButton"), isMarked = markAt(tile) >= 0; markButton.hidden = !isMarked && (placeNumber >= 0 || !state.places.length); writeText(markButton, isMarked ? "★ Marked · remove" : "☆ Mark");
  const button = element("addPlaceButton"); button.hidden = false; button.disabled = placeNumber >= 0; writeText(button, placeNumber >= 0 ? inList : (state.places.length && !example) || startLine ? "＋ Add as place" : state.direction === "to" ? "Show travel times to here" : "Show travel times from here");
  element("compareButton").hidden = true; story.draw(isOpen, element("selectionName").textContent); renderText(); renderAround(); renderPlanner();
  if (selection.announcedTile !== tile) { selection.announcedTile = tile; element("side").scrollTop = 0; announce(element("selectionName").textContent + ". " + element("selectionValues").innerText.replace(/\n+/g, ". ")); }
  if (tooltipAt && !element("tooltip").hidden && tiles.at(tooltipAt[0], tooltipAt[1]) === tile) showTooltip(...tooltipAt);
  keepTappedInView();
}
// Behind "More": the four kinds of day of the chosen spot. The day on the map is there at once; the others are searched for this spot alone (aside.js).
let weekAsked = false;                               // on mobile data the other days are only loaded when asked for
const isWeekOn = () => showsMore && !isArriving() && state.selection && hasValues() && shares && !isComparing() && !longestShown() && !secondShown() && wantedJobs().length > 0 && wantedJobs().length <= settings.placesNamedPerTile && !isTheOnlyPlace(state.selection.tile) && !regionMap.isApartAt(state.selection.tile);
// Trial "weeklist": the same box for more places than that, and for the longest trip. One search from the spot gives the trips of all places (listweek.js).
const isWeekListOn = () => trialChoice("weeklist") === "on" && showsMore && !isArriving() && state.selection && hasValues() && shares && !isComparing() && !secondShown() && !placeAlone() && (wantedJobs().length > settings.placesNamedPerTile || (longestShown() && wantedJobs().length > 1)) && !isTheOnlyPlace(state.selection.tile) && !regionMap.isApartAt(state.selection.tile);
// One row from the hours of each place, by the rules of the map: the hour of a place without a trip counts as a whole day, and only a place that has none in any hour that counts leaves the average empty.
function rowOfList(kind, places, hoursOf) {
  const each = places.map(({ key }) => hoursOf(key)); if (each.some((hours) => !hours)) return { kind, minutes: null };
  const all = places.reduce((sum, { weight }) => sum + weight, 0), none = settings.noConnectionMinutes, isLongest = longestShown(), counted = [...shares.keys()].filter((hour) => shares[hour] > 0);
  const across = (values) => (isLongest ? Math.max(...values) : values.reduce((sum, value, at) => sum + places[at].weight * value, 0) / all);
  const minutes = Float32Array.from({ length: 24 }, (nothing, hour) => (each.some((hours) => hours[hour] >= none) ? none : across(each.map((hours) => hours[hour]))));
  const average = each.some((hours) => counted.every((hour) => hours[hour] >= none)) ? NaN : across(each.map((hours) => counted.reduce((sum, hour) => sum + shares[hour] * hours[hour], 0)));
  return { kind, minutes, average };
}
// The day on the map comes from the map itself: the same number in the box and on the card.
function rowOfMap(kind, places, tile) {
  const value = valueAt(tile); if (value === null || regionMap.wholeValueAt(tile) === null) return { kind, minutes: null };
  // Shorter lists bring the hours of every place; the map lets go of its sums by the hour there.
  if (longestShown() || regionMap.countedAt(tile).length < places.length) return { ...rowOfList(kind, places, (key) => regionMap.hoursAt(key, tile)), average: value };
  const minutes = Float32Array.from({ length: 24 }, (nothing, hour) => { const own = regionMap.valueForShares(tile, Array.from({ length: 24 }, (none, other) => (other === hour ? 1 : 0))); return own === own ? own : settings.noConnectionMinutes; });
  return { kind, minutes, average: value };
}
function weekOfList() {
  const { tile } = state.selection, { listWeek } = regionMap, asks = regionMap.isMetered() && !weekAsked, places = [...targetOfPlaces()].map(([key, { weight }]) => ({ key, weight })), [first] = wantedJobs();
  const jobs = KINDS_OF_DAY.filter(({ key }) => key !== state.kindOfDay).map(({ key }) => ({ ...first, kindOfDay: key }));
  listWeek.want(asks ? null : { tile, jobs, places });
  const now = listWeek.now(), rows = KINDS_OF_DAY.map(({ key }) => { if (key === state.kindOfDay) return rowOfMap(key, places, tile); const hours = listWeek.hoursOf(key); return hours ? rowOfList(key, places, (place) => hours.get(place)) : { kind: key, minutes: null, state: listWeek.stateOf(key) === "failed" ? "failed" : "" }; });
  return { rows, shares, now: state.kindOfDay, spot: tile, asks, coming: now ? "Working out " + kindLabel(now.kindOfDay) + " …" : "The other days follow when the map is finished.", onAsk: () => { weekAsked = true; renderBesideMap(); } };
}
const jobsOfView = (view) => wantedJobs({ direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode, changeTime: state.changeTime, ...view }).map((job) => ({ ...job, key: keyOf(job) }));
// The mean over the places, hour by hour; null until all are there.
function meanHours(jobs, hoursOf) {
  const each = jobs.map((job) => hoursOf(job.key)); if (each.some((hours) => !hours)) return null; if (jobs.length === 1) return each[0];
  const all = jobs.reduce((sum, job) => sum + job.weight, 0);
  return Float32Array.from({ length: 24 }, (nothing, hour) => (each.some((hours) => hours[hour] >= settings.noConnectionMinutes) ? settings.noConnectionMinutes : each.reduce((sum, hours, at) => sum + jobs[at].weight * hours[hour], 0) / all));
}
// What the week and the way back need beside the map is asked for together: want of aside.js takes the whole of it.
function renderBesideMap() {
  if (secondShown()) carefulJobs.there = null;                           // no line about the last trip then, so no search for it either
  if (!regionMap) return;
  if (story) { regionMap.wantAside(-1, []); story.want(showsMore); return; }
  const week = isWeekOn() ? weekOfSpot() : null, back = isBackOn() && backFor === state.selection.tile ? jobsOfView({ direction: otherWay() }) : [];
  const home = isEndOn() && endFor === state.selection.tile ? jobsHome() : [], share = isShareOn() && shareFor === state.selection.tile ? shareOfSpot() : null;
  const company = isCompanyOn() && companyFor === state.selection.tile ? companyOfSpot() : null;
  const together = isTogetherOn() ? togetherJobs() : null, isTogetherHeld = Boolean(together) && regionMap.isMetered() && togetherFor !== state.selection.tile, bothWays = together && !isTogetherHeld ? [...together.there, ...together.back].filter(({ key }) => ![...back, ...home].some((job) => job.key === key)) : [];
  regionMap.wantAside(state.selection ? state.selection.tile : -1, [...bothWays, ...back, ...Object.values(carefulJobs).filter((one) => one && state.selection && one.tile === state.selection.tile && one.view === viewNow()).map((one) => one.job), ...(company && company.job && !(share && share.job) ? [company.job] : []), ...home.filter(({ key }) => !back.some((job) => job.key === key)), ...(share && share.job ? [share.job] : []), ...(week && !week.asks ? week.others.flatMap(({ jobs }) => jobs) : [])]);
  const isList = !week && isWeekListOn(); if (!isList) regionMap.listWeek.want(null);
  renderWeek(element("selectionCard"), element("addPlaceButton"), week ? week.shown() : isList ? weekOfList() : null); renderBack(back); renderShare(share); renderEnd(home); renderCompany(company); renderTogether(together, isTogetherHeld);
}
// Which day is being worked out, and how far it is with several places: never a silent wait.
function comingText(others) {
  const now = regionMap.asideNow(); if (!now) return "The other days follow when the map is finished.";
  const other = others.find(({ kind, jobs }) => jobs.some((job) => job.key === now.key)); if (!other) return "The other days follow in a moment.";
  return "Working out " + kindLabel(other.kind) + (other.jobs.length > 1 ? ", place " + (other.jobs.findIndex((job) => job.key === now.key) + 1) + " of " + other.jobs.length : "") + " …";
}
// How far the clock where one leaves is ahead of the page's; null: the places have different clocks.
function startShift(tile) { const shifts = new Set(state.direction === "to" ? [clockShiftAt(tile)] : wantedJobs().map((job) => clockShiftAt(job.tile))); return shifts.size === 1 ? [...shifts][0] : null; }
function weekOfSpot() {
  const { tile } = state.selection, asks = regionMap.isMetered() && !weekAsked, others = KINDS_OF_DAY.filter(({ key }) => key !== state.kindOfDay).map(({ key }) => ({ kind: key, jobs: jobsOfView({ kindOfDay: key }) }));
  const rowOf = ({ key }) => { const other = others.find(({ kind }) => kind === key), jobs = other ? other.jobs : jobsOfView({});
    return { kind: key, minutes: meanHours(jobs, (name) => (other ? regionMap.hoursAsideAt(name, tile) : regionMap.hoursAt(name, tile))), state: other && jobs.some((job) => regionMap.asideStateOf(job, tile) === "failed") ? "failed" : "" }; };
  return { asks, others, shown: () => ({ rows: KINDS_OF_DAY.map(rowOf), shares, now: state.kindOfDay, spot: tile, shift: startShift(tile), asks, coming: comingText(others), onAsk: () => { weekAsked = true; renderBesideMap(); } }) };
}
// Behind "More": a button, and in its place the answer once it is pressed. The same day and ticket, the other way round.
let backFor = -1;
const otherWay = () => (state.direction === "to" ? "from" : "to"), hasSpotTime = () => valueAt(state.selection.tile) !== null;
const isBackOn = () => showsMore && !isArriving() && state.selection && hasValues() && shares && !isComparing() && !longestShown() && !secondShown() && wantedJobs().length > 0 && wantedJobs().length <= settings.placesNamedPerTile && !isTheOnlyPlace(state.selection.tile) && !regionMap.isApartAt(state.selection.tile);
function renderBack(jobs) {
  let box = document.getElementById("backBox");
  if (!box) {
    box = document.createElement("div"); box.id = "backBox"; box.innerHTML = "<button type=\"button\" id=\"backButton\" class=\"quiet\">And the way back?</button><div id=\"backLine\" class=\"note\" role=\"status\"></div>"; element("selectionCard").insertBefore(box, element("addPlaceButton"));
    element("backButton").onclick = () => { backFor = state.selection.tile; renderBesideMap(); };
  }
  box.hidden = !isBackOn(); if (box.hidden || !jobs.length) carefulJobs.back = null; if (box.hidden) { if (!state.selection) backFor = -1; return; }
  const { tile } = state.selection, isAsked = jobs.length > 0; element("backButton").classList.toggle("isOff", isAsked); element("backLine").classList.toggle("isOff", !isAsked); if (!isAsked) return;
  const made = laterPart("wayback", () => import("./wayback.js")), here = clockShiftAt(tile), there = valueAt(tile), hours = meanHours(jobs, (key) => regionMap.hoursAsideAt(key, tile)), each = jobs.map((job) => ({ name: shortNameOf(job.name.split("/")[0]), direction: job.direction, kindOfDay: job.kindOfDay, hours: regionMap.hoursAsideAt(job.key, tile), trips: (regionMap.tripsAt(job.key, tile) || {}).trips, start: job.direction === "to" ? here : clockShiftAt(job.tile), end: job.direction === "to" ? clockShiftAt(job.tile) : here, careful: () => carefulTrips("back", job, tile) }));
  const isThere = made && hasSpotTime() && hours && each.every((one) => one.hours && one.trips), { time, last } = isThere ? made.wayBackText(there, made.meanOf(hours, shares), each) : { last: "", time: jobs.some((job) => regionMap.asideStateOf(job, tile) === "failed") ? "Back: could not be loaded" : "Back: " + (regionMap.asideNow() ? "calculating…" : "follows when the map is finished") };
  writeHtml(element("backLine"), [time, last].filter(Boolean).map((text) => "<div>" + markNames(escapeText(text)) + "</div>").join(""));
  if (carefulJobs.back && !regionMap.asideKeys().includes(carefulJobs.back.job.key)) queueMicrotask(renderBesideMap);
}
const pairsOf = (found) => found && Array.from({ length: found.trips.length / 2 }, (nothing, at) => [found.trips[2 * at], found.trips[2 * at + 1]]);
// Trial "share": who shares the ride to the chosen spot. A button, then a sentence for one hour of arrival (or of the start of the way back), and two arrows for the hour.
let shareFor = -1, shareHubs = null, shareTables = null; const shareHour = { from: 14, to: 18 };       // shareHubs: null, a promise, "failed" or the list
const pointOfTile = (tile) => { const [latitude, longitude] = tiles.point(tile); return { latitude: latitude / 1e7, longitude: longitude / 1e7 }; };
const sharePeople = () => { const spot = pointOfTile(state.selection.tile); return wantedJobs().filter((job) => !isNearSpot(pointOfTile(job.tile), spot)); };
// The towns of the places, and the full name where two are in one town.
const townsOf = (people) => { const towns = people.map(({ name }) => shortNameOf(name.split(/[,/]/)[0])); return towns.map((town, at) => (town && towns.indexOf(town) === towns.lastIndexOf(town) ? town : people[at].name)); };
// Both know the rides by the usual times for changes, so they are silent while longer ones are asked for.
const isShareOn = () => isOnCard("share") && hasCode("share") && !secondShown() && state.changeTime === CHANGE_TIMES[0].key && state.selection && hasValues() && shares && !isComparing() && !longestShown() && wantedJobs().length <= settings.placesNamedPerTile && !regionMap.isApartAt(state.selection.tile) && sharePeople().length > 1;
function askForHubs() {
  if (shareHubs) return;
  shareHubs = (async () => {
    const canonical = canonicalStations || (countries ? await loadCanonicalStations(countries) : null), offsets = new Map([[manifest.stations.file.file, 0], ...(countries ? countries.feeds.map((feed) => [feed.stations.file, feed.offset]) : [])]);
    return (await loadHubs((file) => offsets.get(file))).map((hub) => (canonical ? { ...hub, station: canonical[hub.station] } : hub));
  })();
  shareHubs.then((found) => { shareHubs = found; }, () => { shareHubs = "failed"; }).then(renderBesideMap);
}
// What the sentence needs: the stations on the way, and the search from or to the spot at these stations.
function shareOfSpot() {
  askForHubs(); if (!Array.isArray(shareHubs)) return { hasFailed: shareHubs === "failed" };
  const { tile } = state.selection, people = sharePeople().map((job) => ({ ...job, key: keyOf(job) })), direction = otherWay(), name = [state.direction, tile, ...people.map(({ key }) => key)].join("\n");
  if (!shareTables || shareTables.name !== name) { const hubs = hubsBetween(shareHubs, people.map((job) => pointOfTile(job.tile)), pointOfTile(tile)); shareTables = { name, hubs, people, tables: null, isAsked: false }; }
  const parts = regionMap.partsOfStations(shareTables.hubs.map((hub) => hub.station)), job = { ...jobOfPlace({ identifierText: tiles.idText(tile), tile, name: "", weight: 1 }, { ...state, direction }), parts }; job.key = keyOf(job);
  return parts && parts.length ? { job } : {};
}
// Two arrows and the hour between them, for the trials "share" and "end".
function hourButtons(row, hours, keyNow) {
  row.innerHTML = "<button type=\"button\" class=\"quiet\" aria-label=\"An hour earlier\">‹</button><span></span><button type=\"button\" class=\"quiet\" aria-label=\"An hour later\">›</button>";
  row.querySelectorAll("button").forEach((button, at) => { button.onclick = () => { hours[keyNow()] = Math.min(23, Math.max(6, hours[keyNow()] + (at ? 1 : -1))); renderBesideMap(); }; });
}
function renderShare(share) {
  let box = document.getElementById("shareBox");
  if (!box) {
    box = document.createElement("div"); box.id = "shareBox"; box.innerHTML = "<button type=\"button\" id=\"shareButton\" class=\"quiet\">Who shares the ride?</button><div id=\"shareAnswer\"><div id=\"shareHour\" class=\"hourChoice\"></div><div id=\"shareLine\" class=\"note\" role=\"status\"></div></div>"; element("selectionCard").insertBefore(box, element("addPlaceButton"));
    element("shareButton").onclick = () => { shareFor = state.selection.tile; renderBesideMap(); };
    hourButtons(element("shareHour"), shareHour, () => state.direction);
  }
  box.hidden = !isShareOn(); if (box.hidden) { if (!state.selection) shareFor = -1; return; }
  element("shareButton").hidden = Boolean(share); element("shareAnswer").hidden = !share; if (!share) return;
  const isTowards = state.direction !== "to", hour = shareHour[state.direction], { tile } = state.selection, { job } = share, say = (text) => writeHtml(element("shareLine"), markNames(escapeText(text)));
  element("shareHour").querySelector("span").textContent = (isTowards ? "There by " : "Way back from ") + hour + ":00";
  if (share.hasFailed || (job && regionMap.asideStateOf(job, tile) === "failed")) { say("Could not be loaded."); return; }
  if (!job) { say(Array.isArray(shareHubs) ? "No train station lies on the way of two of you." : "Loading the stations …"); return; }
  const now = shareTables, { people, hubs } = now, trips = people.map(({ key }) => pairsOf(regionMap.tripsAt(key, tile)));
  if (regionMap.asideStateOf(job, tile) !== "here" || trips.some((one) => !one)) { say(regionMap.asideNow() ? "Looking for common trains …" : "Follows when the map is finished."); return; }
  if (!now.tables) {
    say("Looking for common trains …");
    if (!now.isAsked) { now.isAsked = true; Promise.all([job.key, ...people.map(({ key }) => key)].map((key) => regionMap.timesAtStations(key, hubs.map((hub) => hub.station)))).then(([spotTable, ...tables]) => { now.spotTable = spotTable; now.tables = tables; renderBesideMap(); }); }
    return;
  }
  const names = townsOf(people);
  const found = now[hour] !== undefined ? now[hour] : (now[hour] = commonWay({ people: people.map((person, at) => ({ name: names[at], trips: trips[at] })), tables: now.tables, spotTable: now.spotTable, hubs, limit: (hour - clockShiftAt(tile)) * 3600, isTowards }));
  say(found ? shareText(found, isTowards) : "Not all of you have a trip then.");
}
// Trial "company": how many of a group of five and more travel together. A button, then a percent count and one sentence. A few places: their times are here, only the spot's own search is
// missing, as for "share". A long list keeps no times at stations: one more run over the list, for this spot (askGroup of regionmap.js).
let companyFor = -1, companyNow = null;              // companyNow: { name, hubs, people, hour, limit (that hour by the clock of the meeting place, in seconds of the timetables), spot, job, share, answer }, answer: null, "failed" or what companyOf says
const isCompanyOn = () => isOnCard("company") && hasCode("company") && !secondShown() && state.changeTime === CHANGE_TIMES[0].key && state.selection && hasValues() && shares && !isComparing() && !longestShown() && wantedJobs().length >= LEAST_PEOPLE && !regionMap.isApartAt(state.selection.tile) && sharePeople().length >= LEAST_PEOPLE;
function companyOfSpot() {
  askForHubs(); if (!Array.isArray(shareHubs)) return { hasFailed: shareHubs === "failed" };
  const { tile } = state.selection, people = sharePeople().map((job) => ({ ...job, key: keyOf(job) })), isTowards = state.direction !== "to", hour = shareHour[state.direction], limit = (hour - clockShiftAt(tile)) * 3600, last = isTowards ? limit : -limit, isLong = regionMap.isLong(), name = [state.direction, tile, limit, isLong, ...people.map(({ key }) => key)].join("\n");
  if (companyNow && companyNow.name === name) return companyNow;
  const point = pointOfTile(tile), hubs = hubsBetween(shareHubs, people.map((job) => pointOfTile(job.tile)), point, COMPANY_HUBS), now = companyNow = { name, hubs, people, isTowards, hour, limit, share: 0, answer: null, job: null };
  const isNow = () => companyNow === now, fail = () => { if (isNow()) { now.answer = "failed"; renderBesideMap(); } };
  const count = (tables, spotTable) => {
    const [latitude, longitude] = [point.latitude, point.longitude], metres = (other) => Math.hypot((other.latitude - latitude) * 111200, (other.longitude - longitude) * 111200 * Math.cos(latitude * Math.PI / 180));
    const ways = tables.map((table, at) => waysOver(table, now.spot, metres(pointOfTile(people[at].tile)) * settings.directWalkDetourFactor * 3.6 / settings.walkingKilometresPerHour, last));
    if (isNow()) { now.answer = companyOf({ ways, tables, spotTable, spot: now.spot, onFoot: people.map(({ key }) => regionMap.walksOfPlaceNow(key)), hubs, limit, isTowards }); renderBesideMap(); }
  };
  regionMap.walksOfSpot(tile).then((spot) => {
    if (!isNow()) return; if (!spot) { fail(); return; }
    const stations = [...hubs.map((hub) => hub.station), ...spot.stations], near = new Set(spot.stations); now.spot = spot;
    if (!isLong) {
      const direction = otherWay(), job = { ...jobOfPlace({ identifierText: tiles.idText(tile), tile, name: "", weight: 1 }, { ...state, direction }), parts: regionMap.partsOfStations(stations) }; job.key = keyOf(job); now.job = job;
      now.count = () => { now.count = null; Promise.all([job.key, ...people.map(({ key }) => key)].map((key) => regionMap.timesAtStations(key, stations))).then(([spotTable, ...tables]) => count(tables, spotTable)).catch(fail); };
    } else regionMap.askGroup({ jobs: people, stations, spot, progress: (share) => { if (isNow() && Math.floor(100 * share) !== Math.floor(100 * now.share)) { now.share = share; renderBesideMap(); } }, done: ({ tables, spotTable }) => count(tables, spotTable),
      // Near the spot all times count, to know when everybody can be there at best.
      keep: (pairs, station, spotTable) => (near.has(station) ? pairs.slice() : spotTable.has(station) ? neededPairs(pairs, spotTable.get(station), last) : null) });
    renderBesideMap();
  }).catch(fail);
  return now;
}
function renderCompany(company) {
  let box = document.getElementById("companyBox");
  if (!box) {
    box = document.createElement("div"); box.id = "companyBox"; box.innerHTML = "<button type=\"button\" id=\"companyButton\" class=\"quiet\">How many travel together?</button><div id=\"companyLine\" class=\"note\" role=\"status\"></div>"; element("selectionCard").insertBefore(box, element("addPlaceButton"));
    element("companyButton").onclick = () => { companyFor = state.selection.tile; renderBesideMap(); };
  }
  if (!company && companyNow) { companyNow = null; regionMap.askGroup(null); }
  box.hidden = !isCompanyOn(); if (box.hidden) { if (!state.selection) companyFor = -1; return; }
  element("companyButton").hidden = Boolean(company); element("companyLine").hidden = !company; if (!company) return;
  const { job, answer } = company, isHere = job && regionMap.asideStateOf(job, state.selection.tile) === "here"; if (isHere && company.count) company.count();
  const share = !job ? company.share || 0 : isHere ? 0.99 : regionMap.asideNow() && regionMap.asideNow().key === job.key ? 0.99 * regionMap.asideShare() : 0;
  company.percent = Math.max(company.percent || 0, Math.floor(100 * share));                            // never backwards, also when the map comes first and the count begins again
  const text = company.hasFailed || answer === "failed" || (job && regionMap.asideStateOf(job, state.selection.tile) === "failed") ? "Could not be loaded." : answer ? companyText(answer, company.hour, company.isTowards) : "Looking who travels together: " + company.percent + "%";
  writeText(element("companyLine"), text);
}
// Trial "end": when the meeting at the chosen spot should end. The way home is that "to the places", so with this direction on the map nothing more is searched.
let endFor = -1; const endHour = { end: 14 };
const isEndOn = () => isOnCard("end") && hasCode("end") && !secondShown() && state.selection && hasValues() && shares && !isComparing() && !longestShown() && wantedJobs().length <= settings.placesNamedPerTile && !regionMap.isApartAt(state.selection.tile) && sharePeople().length > 0;
const jobsHome = () => { const near = new Set(sharePeople().map((job) => job.tile)); return jobsOfView({ direction: "to" }).filter((job) => near.has(job.tile)); };
function renderEnd(jobs) {
  let box = document.getElementById("endBox");
  if (!box) {
    box = document.createElement("div"); box.id = "endBox"; box.innerHTML = "<button type=\"button\" id=\"endButton\" class=\"quiet\">When should it end?</button><div id=\"endAnswer\"><div id=\"endHour\" class=\"hourChoice\"></div><div id=\"endLine\" class=\"note\" role=\"status\"></div></div>"; element("selectionCard").insertBefore(box, element("addPlaceButton"));
    element("endButton").onclick = () => { endFor = state.selection.tile; renderBesideMap(); }; hourButtons(element("endHour"), endHour, () => "end");
  }
  box.hidden = !isEndOn(); if (box.hidden) { if (!state.selection) endFor = -1; return; }
  element("endButton").hidden = jobs.length > 0; element("endAnswer").hidden = !jobs.length; if (!jobs.length) return;
  const { tile } = state.selection, found = jobs.map((job) => regionMap.tripsAt(job.key, tile)), trips = found.map(pairsOf); element("endHour").querySelector("span").textContent = "It ends at " + endHour.end + ":00";
  const text = jobs.some((job) => regionMap.asideStateOf(job, tile) === "failed") ? "Could not be loaded." : trips.every(Boolean) ? (trips.every((list) => list.length) ? endText(jobs.map((job, at) => ({ name: townsOf(jobs)[at], weight: job.weight, trips: trips[at], walk: found[at].directWalk })), endHour.end * 3600, clockShiftAt(tile)) : "Not all of you have a trip home.") : regionMap.asideNow() ? "Looking at the ways home …" : "Follows when the map is finished.";
  writeHtml(element("endLine"), markNames(escapeText(text)));
}
// Trial "together": how long everybody can be at this spot on one day (together.js). It needs the single trips both ways, so it is worked out for the tapped spot alone.
let togetherFor = -1;                                // on mobile data the spot for which it was asked
// "Better stay the night" (trial goodfor) and hours together on a day out would contradict each other: then only the first shows, and no trips are searched for the second.
const saysNight = () => Boolean(state.selection) && goodforLineOf(state.selection.tile).isNight === true;
const isTogetherOn = () => isOnCard("together") && !saysNight() && hasCode("together") && !secondShown() && state.selection && hasValues() && shares && !isComparing() && isSeveralOn(wantedJobs().length) && !regionMap.isApartAt(state.selection.tile);
const togetherJobs = () => ({ there: jobsOfView({ direction: "from" }), back: jobsOfView({ direction: "to" }) });
function renderTogether(jobs, isHeld) {
  let box = document.getElementById("togetherBox"); if (!box && !jobs) return;
  if (!box) {
    box = document.createElement("div"); box.id = "togetherBox"; box.innerHTML = "<button type=\"button\" id=\"togetherButton\" class=\"quiet\">How long together on one day?</button><details id=\"togetherFold\"><summary><span id=\"togetherLine\" role=\"status\"></span></summary><div id=\"togetherWhy\" class=\"note\"></div></details>";
    element("selectionValues").after(box); element("togetherButton").onclick = () => { togetherFor = state.selection.tile; renderBesideMap(); };
  }
  box.hidden = !jobs; if (!jobs) return;
  element("togetherButton").hidden = !isHeld; element("togetherFold").hidden = isHeld; if (isHeld) return;
  const { tile } = state.selection, both = [...jobs.there, ...jobs.back], tripsOf = (list) => list.map((job) => regionMap.tripsAt(job.key, tile)), there = tripsOf(jobs.there), back = tripsOf(jobs.back);
  let shown = { line: both.some((job) => regionMap.asideStateOf(job, tile) === "failed") ? "Time together: could not be loaded" : "Time together: calculating…", why: "" };
  if ([...there, ...back].every(Boolean)) shown = togetherText(togetherOf(jobs.there.map((job, at) => ({ name: shortNameOf(nameOfJob(job)).split(",")[0], there: there[at], back: back[at], shift: clockShiftAt(job.tile) }))), { clockText: clockOfTrips, shift: clockShiftAt(tile), dayText: kindLabel(state.kindOfDay) });
  writeText(element("togetherLine"), shown.line); writeText(element("togetherWhy"), shown.why);
  element("togetherFold").classList.toggle("isEmpty", !shown.why);
}
// On a laptop the card lies on the map. When it, or the strip of a trial, covers the spot that was clicked, the map moves the shorter way out from under it.
// The card grows while its times come in, so the map waits until the times are there and the height has stayed the same for a moment: one move, not three.
// No move any more after the visitor has moved the map.
let tappedTimer = 0;
function keepTappedInView() {
  clearTimeout(tappedTimer); const selection = state.selection; if (!selection || !selection.isTapped || narrowScreen.matches) return;
  const height = element("selectionCard").clientHeight, isWaiting = hasValues() && valueAt(selection.tile) === null && performance.now() - selection.tappedAt < settings.tappedPatience;
  tappedTimer = setTimeout(() => {
    if (state.selection !== selection || !selection.isTapped) return;
    if (isWaiting || element("selectionCard").clientHeight !== height) { keepTappedInView(); return; }
    const frame = element("map").getBoundingClientRect(), [latitude, longitude] = tiles.point(selection.tile), spot = mapView.map.project([longitude / 1e7, latitude / 1e7]);
    let across = 0, down = 0;
    for (const cover of [element("selectionCard"), element("trialStrip")]) {
      if (!cover || !cover.checkVisibility()) continue;
      const box = cover.getBoundingClientRect(), below = box.bottom + settings.tappedRoom - (frame.top + spot.y + down), aside = box.right + settings.tappedRoomAside - (frame.left + spot.x + across);
      if (below > 1 && aside > 1) { if (aside < below) across += aside; else down += below; }
    }
    if (across || down) mapView.map.panBy([-across, -down], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 });
  }, settings.tappedPause);
}
// The example of a trial chooses its spot itself, so the map goes where the spot can be seen: between card and legend, on a laptop beside the card.
function showChosenSpot() {
  const { selection } = state; if (!selection) return;
  const frame = element("map").getBoundingClientRect(), card = element("selectionCard").getBoundingClientRect(), legend = element("legend").getBoundingClientRect(), strip = element("trialStrip").getBoundingClientRect(), isNarrow = narrowScreen.matches;
  const left = (isNarrow ? 0 : card.right - frame.left) + 40, right = frame.width - 60, top = (isNarrow ? card.bottom : strip.height ? strip.bottom : frame.top) - frame.top + 40, bottom = Math.max(top + 20, (isNarrow ? Math.min(design ? design.freeUntil() : legend.top, strip.height ? strip.top : Infinity) : frame.bottom) - frame.top - 30);
  const [latitude, longitude] = tiles.point(selection.tile), { x, y } = mapView.map.project([longitude / 1e7, latitude / 1e7]); if (x >= left && x <= right && y >= top && y <= bottom) return;
  mapView.map.panBy([x - Math.min(right, Math.max(left, x)), y - Math.min(bottom, Math.max(top, y))], { duration: 300 });
}
// The last row behind "More": this trip in a planner of single trips (settings.tripPlanner). A plain link: nothing is sent before it is pressed. With several places a list beside it says for which one.
const plannedPlaces = () => { const tile = state.selection ? state.selection.tile : -1; return example || !(tile >= 0) ? [] : (placeAlone() ? [placeAlone()] : state.places).filter((place) => place.tile !== tile); };
let plannedFor = null;
function renderPlanner() {
  let box = element("plannerBox"); const places = design && showsMore && !isComparing() ? plannedPlaces() : []; if (!box && !places.length) return;
  if (!box) {
    box = document.createElement("div"); box.id = "plannerBox"; (story ? story.foot : element("selectionCard")).append(box);
    box.innerHTML = '<div><a target="_blank" rel="noopener noreferrer"></a><label><span></span> <select translate="no"></select></label></div><div class="note"></div>'; box.querySelector("select").onchange = ({ target }) => { plannedFor = plannedPlaces()[target.value]; renderPlanner(); };
  }
  box.hidden = !places.length; if (box.hidden) return; const link = box.querySelector("a"), list = box.querySelector("select"), isTo = state.direction === "to", at = Math.max(0, places.indexOf(plannedFor)), pointOf = (tile) => tiles.point(tile).map((degrees) => (degrees / 1e7).toFixed(5)).join(), names = places.map((place) => shortNameOf(place.name) || "Place");
  const own = pointOf(places[at].tile), here = pointOf(state.selection.tile), address = settings.tripPlanner.address(isTo ? here : own, isTo ? own : here); if (link.href !== address) link.href = address;
  writeText(link, "Open in " + settings.tripPlanner.name); list.parentNode.hidden = places.length < 2; writeText(box.querySelector("label span"), isTo ? "to" : "from");
  if (list.dataset.names !== names.join("\n")) { list.dataset.names = names.join("\n"); list.replaceChildren(...names.map((name, number) => new Option(name, number))); } if (+list.value !== at) list.value = at;
  writeText(box.querySelector(".note"), "Single trips, not this map’s average. " + settings.tripPlanner.company + " then sees both spots.");
}
// "The area around it": the times of all homes in a circle around the chosen tile.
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
    box = document.createElement("div"); box.id = "aroundBox"; (story ? story.foot : element("selectionCard")).append(box);
    box.innerHTML = '<button type="button" id="aroundButton" class="quiet" aria-expanded="false" aria-controls="aroundPart">The area around it</button><div id="aroundPart" hidden><div id="aroundRadii" role="group" aria-label="Distance" style="display:flex;gap:6px;margin:8px 0"></div><div id="aroundTimes" role="status"></div></div>';
    for (const radius of AROUND_RADII) { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; button.textContent = aroundText(radius); button.dataset.radius = radius; button.onclick = () => { aroundRadius = radius; renderAround(); showAround(); }; element("aroundRadii").append(button); }
    element("aroundButton").onclick = () => { aroundFor = aroundFor === state.selection.tile ? -1 : state.selection.tile; renderAround(); if (aroundFor >= 0) showAround(); };
  }
  const tile = state.selection ? state.selection.tile : -1, isFit = tile >= 0 && hasValues() && !isComparing() && !element("selectionCard").classList.contains("showsLess"), isOpen = isFit && aroundFor === tile;
  box.hidden = !isFit; if (!isOpen) aroundFor = -1; element("aroundPart").hidden = !isOpen; element("aroundButton").setAttribute("aria-expanded", String(isOpen)); drawAround(isOpen ? aroundRing(tile, aroundRadius) : null);
  const isSmall = isOpen && element("selectionCard").getBoundingClientRect().width > 0.6 * mapView.map.getContainer().clientWidth; writeText(element("aroundButton"), isSmall ? "Back to the card" : story ? "Area on the map" : "The area around it");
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
  if (state.selection && state.places.some((place) => place.tile === state.selection.tile)) { state.selection = null; renderSelection(); }      // the map and the search are free for the next place
  element("searchInput").value = "";
}
// Says so when nothing joins the place added last to the others. That is known only once the station it lies at is.
let addedLast = null;
function tellWhenApart() {
  if (placesAreApart()) writeText(element("placesHint"), APART_TEXT);
  const place = addedLast;
  if (!place || !countries || countedJobs.length < wantedJobs().length || !groupsOfCountedPlaces()) return;
  addedLast = null; renderPlaces();
  if (state.places.includes(place) && placesAreApart()) showFinderNote("Nothing connects " + place.name + " with the other places on this map yet, so the map stays grey.", true, { label: "Take it out again", run: () => { showFinderNote(""); state.places = state.places.filter((other) => other !== place); placesChanged(); } });
}
// The example's times are ready for the view the page starts with, so somebody who left the page with another one starts without it, as before.
function keepsUsualView() { try { const kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null") || {}; return [[kept.direction, DIRECTIONS], [kept.kindOfDay, KINDS_OF_DAY], [kept.ticketMode, TICKET_MODES], [kept.changeTime, CHANGE_TIMES]].every(([value, options]) => value === undefined || value === options[0].key); } catch (error) { return true; } }
// Whoever comes without a place or a list sees the map at work, like an arcade machine that plays by itself until somebody does. The times come ready-made
// with the site (regionmap.js, bringExample); without that file, or with data saving on, the map starts empty. The example is never kept. "#example=off" leaves it out, for the checks.
const wantsExample = () => settings.startsWithExample && new URLSearchParams(location.hash.slice(1)).get("example") !== "off" && !startedAgain && !keptPlacePoints(true).length && keepsUsualView() && !linkInAddress() && !(navigator.connection && navigator.connection.saveData);
const exampleNote = () => "An example: how long it takes " + state.direction + " " + settings.examplePlace.name + ". Now search or tap your own place.";
// The part of the map the ready-made times cover fills every screen: a large one comes closer.
function showExampleView() {
  const [west, south, east, north] = settings.examplePlace.box, { clientWidth, clientHeight } = element("map"), heightOf = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)) * 180 / Math.PI;
  const zoom = Math.max(settings.examplePlace.zoom, Math.log2(clientWidth * 360 / (512 * (east - west))), Math.log2(clientHeight * 360 / (512 * (heightOf(north) - heightOf(south)))));
  mapView.map.jumpTo({ center: [settings.examplePlace.longitude, settings.examplePlace.latitude], zoom });
}
async function showExample() {
  const { name, latitude, longitude } = settings.examplePlace;
  await tiles.bring([[latitude, longitude]]); const tile = tiles.at(latitude, longitude); if (tile < 0) return false;
  const place = { identifierText: tiles.idText(tile), tile, name, weight: 1 };
  const isHere = await regionMap.bringExample([place.identifierText, DIRECTIONS[0].key, KINDS_OF_DAY[0].key, TICKET_MODES[0].key].join("|")).catch(() => false);
  if (!isHere || guided || state.places.length || state.awayPlaces.length || state.selection) return false;
  state.places.push(example = place); renderPlaces(); renderLists(); renderMarkers(); refreshValues();
  if (element("finderNote").hidden) showFinderNote(exampleNote(), true);
  return true;
}
function endExample() { example = null; if (finderNoteText.startsWith("An example:")) showFinderNote(""); }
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
  if (example) { state.places = state.places.filter((other) => other !== example); endExample(); }
  state.places.push(place); closesWithTheMap = isTidy() ? place : null;
  tellNamesakesApart(place);
  placesChanged();
  // The search had brought the map to street level: back out to where the colours say something, with all places in view.
  // Only when the page moved the map there and the visitor has not moved it since. Not asked: how close the map is now, it may still be on its way there.
  if (design) showAdded(mapView.isWhereThePageBroughtIt()); else if (mapView.isWhereThePageBroughtIt()) showSurroundings();
}
// A single place is shown closer, in the middle. In the wide view the land around a small town is nearly all one colour.
const opensCloser = (places) => places.length === 1, zoomOfOnePlace = () => (narrowScreen.matches ? settings.zoomOfOnePlaceOnPhones : settings.zoomOfOnePlace);
const showPlaces = (padding, duration) => mapView.map.fitBounds(placesBounds(), { padding: design ? design.padding(padding) : padding, maxZoom: opensCloser(state.places) ? zoomOfOnePlace() : settings.zoomAfterAdding, duration });
// A button under + and − shows all places while one of them is out of view; the next tap brings back exactly the view from before. That way back ends
// as soon as the map is moved in any other way.
let viewBefore = null, overviewButton = null, isOverviewMove = false;
const OVERVIEW_SIGNS = { all: '<path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4"/><circle cx="6.5" cy="7" r="1" fill="currentColor"/><circle cx="11.5" cy="11" r="1" fill="currentColor"/>', back: '<path d="M7 3 3 7l4 4"/><path d="M3 7h7a4 4 0 0 1 0 8H7"/>' };
// The part of the map that is free of the card and the colours, as room to its edges: { top, bottom, left, right }.
function roomAround() {
  if (design && !narrowScreen.matches) return roomBeside();
  const frame = mapView.map.getContainer().getBoundingClientRect(), room = { top: 40, bottom: 40, left: 40, right: 60 }; if (!narrowScreen.matches) return room;
  const covers = [element("finder"), element("selectionCard")].filter((one) => one.checkVisibility()).map((one) => one.getBoundingClientRect().bottom - frame.top), top = Math.max(0, ...covers) + 24, bottom = frame.bottom - (design ? design.freeUntil() : element("legend").getBoundingClientRect().top) + 24;
  return frame.height - top - bottom > 90 ? { top, bottom, left: 30, right: 60 } : room;
}
// The new design: what lies on the map, as boxes in the map's own points. A place under one of them is not seen.
function coversOfMap() {
  const frame = mapView.map.getContainer().getBoundingClientRect();
  return ["side", "finder", "searchResults", "selectionCard", "legend", "panel", "trialStrip", "startNote"].map(element).filter((one) => one.checkVisibility() && one.id !== (narrowScreen.matches ? "side" : "finder")).map((one) => one.getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left: left - frame.left, right: right - frame.left, top: top - frame.top, bottom: bottom - frame.top })).filter(({ left, right, top, bottom }) => right > left && bottom > top && right > 0 && bottom > 0 && left < frame.width && top < frame.height);
}
// On a laptop card and legend stand at the left edge of the map: the room beside them, or the one between them, whichever is larger.
function roomBeside() {
  const { width, height } = mapView.map.getContainer().getBoundingClientRect(), room = { top: 40, bottom: 40, left: 40, right: 60 }, covers = coversOfMap(); if (!covers.length) return room;
  const beside = { ...room, left: Math.max(...covers.map(({ right }) => right)) + 30 }, between = { ...room, top: Math.max(40, ...covers.filter(({ top }) => top < height / 3).map(({ bottom }) => bottom + 24)), bottom: Math.max(40, ...covers.filter(({ top }) => top >= height / 3).map(({ top }) => height - top + 24)) };
  const sizeOf = ({ top, bottom, left, right }) => Math.max(0, width - left - right) * Math.max(0, height - top - bottom); return sizeOf(beside) >= sizeOf(between) ? beside : between;
}
const isOutOfSight = (places) => { const { map } = mapView, { clientWidth, clientHeight } = map.getContainer(), covers = design ? coversOfMap() : []; return places.some((place) => { const [latitude, longitude] = tiles.point(place.tile), { x, y } = map.project([longitude / 1e7, latitude / 1e7]); return x < 0 || y < 0 || x > clientWidth || y > clientHeight || covers.some(({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom); }); };
// Card, legend and panel come and go without the map moving.
let roomTimer = 0; function roomChanged() { clearTimeout(roomTimer); roomTimer = setTimeout(() => { if (mapView && tiles && regionMap && !mapView.map.isMoving()) renderOverview(); }, 150); }
// After a place was added, all of them come to stand where nothing lies on them: once the card is gone and the panel has its new height.
function showAdded(isBrought) {
  setTimeout(() => { if (!state.places.length || !isBrought && !isOutOfSight(state.places)) return; if (isBrought) design.makeRoom(); if (isBrought) mapView.map.fitBounds(placesBounds(), { padding: roomAround(), maxZoom: opensCloser(state.places) ? zoomOfOnePlace() : settings.zoomAfterAdding, duration: calmDuration(800) }); else { viewBefore = null; toOverviewAndBack(); } }, 250);
}
const calmDuration = (duration) => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration);
function toOverviewAndBack() {
  const { map } = mapView, duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600;
  if (viewBefore) { const view = viewBefore; viewBefore = null; map.easeTo({ ...view, duration }); return; }
  const view = { center: map.getCenter(), zoom: map.getZoom() }; if (design) design.makeRoom();
  isOverviewMove = true; showPlaces(roomAround(), duration); isOverviewMove = false; viewBefore = view; renderOverview();
}
function renderOverview() {
  if (!mapView) return;
  if (!overviewButton) {
    const { map } = mapView, box = document.createElement("div"); overviewButton = document.createElement("button"); overviewButton.type = "button"; overviewButton.id = "overviewButton"; overviewButton.onclick = toOverviewAndBack;
    box.className = "maplibregl-ctrl maplibregl-ctrl-group"; box.append(overviewButton); map.addControl({ onAdd: () => box, onRemove: () => box.remove() }, "top-right");
    map.on("movestart", () => { if (!isOverviewMove) viewBefore = null; }); map.on("moveend", renderOverview);
  }
  if (!state.places.length) viewBefore = null;
  const isOut = isOutOfSight(state.places);
  overviewButton.hidden = overviewButton.parentElement.hidden = !viewBefore && !isOut;
  const label = viewBefore ? "Back to where you were" : state.places.length === 1 ? "Show your place" : "Show all your places"; if (overviewButton.title === label) return;
  overviewButton.title = label; overviewButton.setAttribute("aria-label", label); overviewButton.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + OVERVIEW_SIGNS[viewBefore ? "back" : "all"] + "</svg>";
}
function showSurroundings() { showPlaces(40, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800); }

let tooltipAt = null;                                    // where the box beside the mouse stands: it is written again when the exact time is there
// "Hear the map" (hear.js): the time where the pointer or finger rests, as plucks of a harp to be counted. Off at every visit; nothing is loaded, and no sound made, before its button is pressed.
// In the new design it stands behind "⋯" without a trial of its own, counted in quarter hours.
const hearWay = () => { const way = trialChoice("hear"); return way === "off" && design ? "on" : way; };
let hearing = null, hearWays = null, heardPlan = null, heardOf = "", hidesHeard = false;
const hearSide = (x) => 2 * x / Math.max(1, element("map").clientWidth) - 1;
// Where the time is still being worked out it is struck as soon as it is there, if one is still at the same spot.
let hearWaits = 0, hearIsTap = false;
function hearTile(tile, x, isTap = false, patience = 100) {
  clearTimeout(hearWaits); hearIsTap = isTap; if (!hearing || isComparing()) return; const value = tile >= 0 && hasValues() ? valueAt(tile, true) ?? null : null; heardOf = ""; hearing.point(tile, value, hearSide(x), isTap);
  if (value === null && tile >= 0 && patience) hearWaits = setTimeout(() => hearTile(tile, x, isTap, patience - 1), 200);
}
function hearLeft() { if (!hearIsTap) clearTimeout(hearWaits); if (hearing) hearing.left(); }
function renderHearing(failure = "") {
  const isOn = Boolean(hearing), way = hearWays && hearWays[hearWay()], isFinger = matchMedia("(pointer: coarse)").matches; if (!isOn) { hidesHeard = false; drawHeard(null); }
  writeText(element("hearButton"), isOn ? "Stop the sound" : "Hear the map"); element("hearButton").setAttribute("aria-pressed", String(isOn)); element("hearVolumeLabel").hidden = element("hearTest").hidden = !isOn;
  element("hearTest").setAttribute("aria-pressed", String(hidesHeard)); element("hearTest").classList.toggle("on", hidesHeard); document.body.classList.toggle("hidesHeard", hidesHeard);
  writeText(element("hearHint"), failure || (!isOn || !way ? "" : (isFinger ? (hidesHeard ? "Hold a finger on the map; a tap would show the time. " : "Tap the map, or hold a finger on it. ") : hidesHeard ? "Rest on the map; a click would show the time. " : "Rest on the map, or use the arrow keys on it. ") + way.say + " Rounded to " + way.unit + " minutes. One very short, very high tick: under " + way.least + ". A quick run downwards: over 24 hours."));
}
// The line that shows what is being struck: a dot for every pluck, lit as it sounds. It stands under the button, or over the map while the button is out of sight.
function drawHeard(plan) {
  const line = element("hearLine"); heardPlan = plan; line.hidden = !plan; line.replaceChildren(); if (!plan) return;
  const make = (className, text = "") => { const one = document.createElement("span"); one.className = className; if (text) writeText(one, text); return one; }, { minutes, kinds } = plan;
  if (hidesHeard && !plan.isIntro) { const show = document.createElement("button"); show.type = "button"; show.className = "quiet"; writeText(show, "Show the time"); show.onclick = () => { const wasHidden = hidesHeard; hidesHeard = false; drawHeard(plan); hidesHeard = wasHidden; lightHeard(plan.strokes.length); }; line.append(make("", "How long was that? "), show); }
  else {
    const time = plan.isIntro ? "The strings" : minutes !== minutes ? "over 24 h" : !minutes ? "under " + hearWays[hearWay()].least : "about " + timeText(minutes);
    if (heardOf) line.append(make("", heardOf + ": ")); line.append(make("hearTime", time));
    kinds.forEach(({ string, count, word }, number) => { const group = make("hearKind"), dots = make("hearDots"); dots.setAttribute("aria-hidden", "true"); for (let one = 0; one < count; one++) dots.append(make("hearDot " + string)); group.append(dots, make("", word)); line.append(make("", number ? (plan.isIntro ? ", " : " + ") : plan.isIntro ? ": " : " = "), group); });
  }
  const row = element("hearRow"), box = element("hearButton").getBoundingClientRect(), there = box.width && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2), isFloating = !(there && row.contains(there));
  line.classList.toggle("isFloating", isFloating); if (!isFloating) { line.style.bottom = ""; element("hearHint").before(line); return; }
  document.body.append(line); const own = line.getBoundingClientRect(), low = [...document.querySelectorAll("#legend, #panel, #selectionCard, .nd-sheet, .nd-card")].filter((one) => one.checkVisibility()).map((one) => one.getBoundingClientRect()).filter(({ top, left, right }) => top > innerHeight / 3 && right > own.left && left < own.right);
  line.style.bottom = Math.max(8, innerHeight - Math.min(innerHeight, ...low.map(({ top }) => top)) + 8) + "px";
}
function lightHeard(count) {
  if (!heardPlan) return; const dots = [...element("hearLine").querySelectorAll(".hearDot")], counted = heardPlan.strokes.filter(({ kind }) => kind >= 0), done = heardPlan.strokes.slice(0, count).filter(({ kind }) => kind >= 0);
  counted.forEach((stroke, index) => { if (dots[index]) { dots[index].classList.toggle("lit", index < done.length); dots[index].closest(".hearKind").classList.toggle("lit", done.some(({ kind }) => kind === stroke.kind)); } });
}
async function switchHearing() {
  if (hearing) { hearing.stop(); hearing = null; renderHearing(); return; }
  let context; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; context = new AudioContext(); context.resume().catch(() => { /* the first pluck tries again */ }); } catch { renderHearing("This browser cannot play it."); return; }      // "ambient": an iPhone's silent switch silences it, and music that is playing goes on
  const waiting = hearing = { point() {}, left() {}, introduce() {}, setWay() {}, setVolume() {}, stop() { context.close().catch(() => { /* already closed */ }); } }; renderHearing();
  try { const { createHearing, WAYS } = await import("./hear.js"); hearWays = WAYS; if (hearing === waiting) { hearing = createHearing({ context, way: hearWay(), volume: element("hearVolume").value / 100, onPlan: drawHeard, onStroke: lightHeard, onQuiet: () => { if (!hidesHeard && element("hearLine").classList.contains("isFloating")) drawHeard(null); } }); renderHearing(); hearing.introduce(); } }
  catch { if (hearing === waiting) { waiting.stop(); hearing = null; renderHearing("The sound could not be loaded. Try again."); } }
}
// Only with the trial (hear); turned off, it falls silent.
function showHearing() { const isOn = hearWay() !== "off"; element("hearRow").hidden = !isOn; if (!isOn && hearing) switchHearing(); if (isOn && hearing) { const isNew = hearing.setWay(hearWay()); renderHearing(); if (isNew) hearing.introduce(); } }
// With the example of the trial: a spot near, one farther and one far away, each struck by its own button.
function renderHearSpots() {
  const box = element("hearSpots"), spots = guided && strip && strip.keys[strip.at] === "hear" && codeHere.has("guide") ? GUIDES.hear.spots : []; if (box.childElementCount === spots.length) return;
  box.replaceChildren(...spots.map(([word, name, longitude, latitude]) => { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; writeHtml(button, word + ": " + nameText(name)); button.onclick = () => hearSpot(name, latitude, longitude); return button; }));
}
let spotRun = null;
async function hearSpot(name, latitude, longitude) {
  const run = spotRun = {}, { map } = mapView; if (!hearing) { await switchHearing(); await new Promise((resolve) => setTimeout(resolve, 3000)); if (run !== spotRun) return; } if (!map.getBounds().contains([longitude, latitude])) map.jumpTo({ center: [longitude, latitude] });
  await tiles.bring([[latitude, longitude]]); const tile = tiles.at(latitude, longitude);
  clearTimeout(hearWaits);
  for (let turn = 0; turn < 200 && run === spotRun && hearing && guided; turn++) {
    const value = hasValues() ? valueAt(tile, turn > 60) ?? null : null; if (value !== null) { heardOf = name; hearing.point(tile, value, hearSide(map.project([longitude, latitude]).x), true); mapView.setSelection(tiles.outline(tile)); return; }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}
element("hearTest").addEventListener("click", () => { hidesHeard = !hidesHeard; drawHeard(null); renderHearing(); });
element("hearButton").addEventListener("click", switchHearing);
element("hearVolume").addEventListener("input", () => { if (hearing) hearing.setVolume(element("hearVolume").value / 100); });
// aboveFinger: the box stands above the finger, which would cover it.
function showTooltip(latitude, longitude, x, y, aboveFinger) {
  tooltipAt = [latitude, longitude, x, y, aboveFinger];
  const tooltip = element("tooltip");
  if (!drawn) { tooltip.hidden = true; mapView.revealMarkers(x, y, -1, false, settings.markerPointing); return; }
  const index = tiles.at(latitude, longitude); hearTile(index, x);
  mapView.revealMarkers(x, y, index < 0 ? -1 : state.places.findIndex((place) => place.tile === index), false, settings.markerPointing);
  if (index < 0) { tooltip.hidden = true; return; }
  markLegend(index, true); sawTimeOf(index);
  const lines = ["<span class=\"quietText\" translate=\"no\">" + escapeText(nameOfTile(index)) + "</span>", ...valueLines(index, false, aboveFinger ? "whole" : true)];
  if (!hasValues()) lines.push(wantedJobs().length ? "calculating…" : (showsStartMap() && startMapLine(index)) || "no travel times yet: add a place");
  writeHtml(tooltip, markNames(lines.join("<br>"))); tooltip.hidden = false;
  const mapBox = element("map").getBoundingClientRect();
  tooltip.style.left = Math.min(mapBox.left + x + 14, window.innerWidth - tooltip.offsetWidth - 8) + "px";
  tooltip.style.top = Math.min(mapBox.top + y + 14, window.innerHeight - tooltip.offsetHeight - 8) + "px";
  if (aboveFinger) { tooltip.style.left = Math.max(8, Math.min(mapBox.left + x - tooltip.offsetWidth / 2, window.innerWidth - tooltip.offsetWidth - 8)) + "px"; tooltip.style.top = Math.max(8, mapBox.top + y - tooltip.offsetHeight - 44) + "px"; }
}

// ---------------------------------------------------------------------------------------------------------------------
// Search and "my location"

// action: { label, run }: a button behind the text.
let finderNoteText = "";
function showFinderNote(text, stay, action) {
  finderNoteText = text;
  showNote(element("finderNote"), text, action);
  clearTimeout(finderNoteTimer);
  if (text && !stay) finderNoteTimer = setTimeout(() => { element("finderNote").hidden = true; }, 6000);
}
function showNote(note, text, action) {
  note.innerHTML = markNames(escapeText(text)); note.hidden = !text;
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
  searchIsReady = true; designStands();
  if (trials) trials.start(); else if (new URLSearchParams(location.hash.slice(1)).has("trials") && !stripWasClosed()) tellTrials();
  const run = waitingForSearch; waitingForSearch = null; document.body.classList.remove("searchWaits");
  if (run) { showFinderNote(""); run(); }
}
// Beside a search result stands the time the map shows there, in its colour, so that nobody has to choose it to see the time.
// Times the map has already stand there at once. The others are asked for after a pause, for the first results only, and not at all where data
// may cost money: with data saving on or on a mobile network. A phone whose browser does not tell the network asks for the first one: choosing it would load the same.
let resultTimes = [], askedResults = [], resultTimesTimer = 0;      // [{ tile, element }], the entries on the screen; the tiles asked for
const askTimes = () => regionMap.time([...(timesOwnPlaces() ? state.places.map((place) => place.tile) : []), ...askedResults, ...marksInView()]);
function resultTimesToAsk() {
  const line = navigator.connection, network = line && line.type && line.type !== "unknown" ? line.type : "";
  if (Boolean(line && line.saveData) || network === "cellular") return 0;
  return !network && matchMedia("(pointer: coarse)").matches ? 1 : settings.resultTimesAsked;
}
function setAskedResults(next) { if (!next.length && !askedResults.length) return; askedResults = next; if (hasValues()) askTimes(); }
function pauseResultTimes() { clearTimeout(resultTimesTimer); setAskedResults([]); }
function timeResults(shown) {
  pauseResultTimes(); resultTimes = shown; renderResultTimes();
  const most = resultTimesToAsk(); if (shown.length && most) resultTimesTimer = setTimeout(() => setAskedResults(shown.slice(0, most).map((one) => one.tile)), settings.resultTimesPause);
}
function renderResultTimes() {
  for (const { tile, element: line } of resultTimes) {
    const isOwn = state.places.some((place) => place.tile === tile), value = tile >= 0 && hasValues() && !isOwn ? regionMap.finalValueAt(tile) : null, isKnown = value !== null && value === value && value < settings.noConnectionMinutes;
    let text = isOwn ? "your place" : value === null || (value !== value && regionMap.isApartAt(tile)) ? "" : !isKnown ? "no connection" : minutesText(value);
    if (text === "no connection" && trialChoice("resultmaps") === "on") text = "no trip";      // beside the outline there is less room
    writeText(line, text);
    line.classList.toggle("isWord", !isKnown);
    line.style.setProperty("--here", isKnown && text ? colourOnMap(value, tile, false, suitsShown() ? suitAt(tile) : NaN) : "transparent");
  }
}
// The places last chosen from the search, newest first, in this browser only. The search field offers them before anything is typed.
const SEARCHED_KEY = settings.storageKey + "-searched";
function searchedBefore() { try { const kept = JSON.parse(localStorage.getItem(SEARCHED_KEY) || "[]"); return Array.isArray(kept) ? kept.filter((one) => one && typeof one.label === "string" && Number.isFinite(one.latitude) && Number.isFinite(one.longitude)).map((one) => ({ ...one, detail: String(one.detail || ""), country: String(one.country || ""), ...nearOf(one) })) : []; } catch (error) { return []; } }
function keepSearched(result) {
  const { label, detail = "", country = "", latitude, longitude, near, apart } = result, others = searchedBefore().filter((one) => one.label !== label || Math.hypot(one.latitude - latitude, one.longitude - longitude) > 0.02);
  try { localStorage.setItem(SEARCHED_KEY, JSON.stringify([{ label, detail, country, latitude, longitude, near, apart }, ...others].slice(0, settings.searchedKept))); } catch (error) { /* no storage: nothing is offered */ }
}
function setUpSearch() {
  const input = element("searchInput"), box = element("searchResults");
  let typingTimer = null, pickFirst = false;
  // isAsking: the question the list is waiting for. Closing the list ends it, so that a late answer does not open it again.
  let isAsking = null, shownFor = "", shownCount = 0;
  let timed = [];
  let offersEarlier = false;
  const hide = () => { offersEarlier = false; isAsking = null; box.hidden = true; box.textContent = ""; timed = []; timeResults(timed); };
  const pick = (result) => { keepSearched(result); hide(); showFinderNote(""); input.blur(); selectPoint(result.latitude, result.longitude, result.label, true).then((isThere) => { if (isThere) { state.selection.near = result.near; state.selection.apart = apartOf(result); state.selection.detail = result.detail; renderSelection(); } if (isThere) element("addPlaceButton").focus({ preventScroll: true }); }); };
  // Entries on the screen are never made anew or moved for the same question: a finger may be on its way to one.
  function show(results, question, isWaiting) {
    offersEarlier = false; const more = box.querySelector(".searchMore"); if (more) more.remove();
    if (box.hidden || shownFor !== question || box.childElementCount !== shownCount) { box.textContent = ""; shownFor = question; shownCount = 0; timed = []; }
    for (const result of results.slice(shownCount)) {
      const button = document.createElement("button"); button.type = "button"; button.className = "searchResult";
      const label = document.createElement("span"); label.textContent = result.label; label.translate = false;      // a translating browser would turn "Nice" and "Reading" into words
      const detail = document.createElement("small");
      const key = tiles.isKnownAt(result.latitude, result.longitude) && tiles.at(result.latitude, result.longitude) >= 0 ? keyOfTile(tiles.at(result.latitude, result.longitude)) : "", country = result.country || (key === HOME_KEY ? "Germany" : key ? countryNames([key]) : "");
      detail.textContent = [result.detail, country.replace(/^the /, "The ")].filter(Boolean).join(" · ");
      button.append(label, detail); button.onclick = () => pick(result);
      const add = document.createElement("button"); add.type = "button"; add.className = "addResult"; add.textContent = "＋"; add.title = "Add as place"; add.setAttribute("aria-label", "Add as place:"); add.id = "addResult" + box.childElementCount; label.id = add.id + "Name"; add.setAttribute("aria-labelledby", add.id + " " + label.id);      // the name by itself: in the label it would be translated
      add.onclick = () => { keepSearched(result); hide(); showFinderNote(""); input.blur(); addResultAsPlace(result); };
      if (state.places.length) {      // its room is kept from the start: nothing moves when the time comes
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
  // Nothing typed yet, or one or two letters: places searched before. Those on the map already are left out.
  function showEarlier(letters) {
    if (!searchIsReady) return;
    const isPlace = (one) => state.places.some((place) => place.name === one.label || (tiles.isKnownAt(one.latitude, one.longitude) && tiles.at(one.latitude, one.longitude) === place.tile));
    const begins = letters.toLocaleLowerCase(), found = searchedBefore().filter((one) => one.label.toLocaleLowerCase().startsWith(begins) && !isPlace(one)).slice(0, settings.searchedShown);
    if (!found.length) return;
    hide(); show(found, null); offersEarlier = true;
    const line = document.createElement("div"), forget = document.createElement("button"); line.className = "searchedLine"; line.append("Searched before, kept in this browser only ", forget);
    forget.type = "button"; forget.className = "quiet"; forget.textContent = "Forget"; forget.onclick = () => { try { localStorage.removeItem(SEARCHED_KEY); } catch (error) { /* no storage */ } hide(); input.focus(); };
    box.append(line);
  }
  const closeEarlier = (event) => { if (offersEarlier && !box.contains(event.target) && event.target !== input) hide(); };
  document.addEventListener("pointerdown", closeEarlier); document.addEventListener("focusin", closeEarlier);
  async function run() {
    const question = input.value.trim();
    if (question.length < 3) { hide(); if (document.activeElement === input) showEarlier(question); if (!searchIsReady && waitingForSearch) { waitingForSearch = null; document.body.classList.remove("searchWaits"); showFinderNote(""); } return; }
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
  input.addEventListener("focus", () => { input.select(); if (box.hidden) showEarlier(""); }); input.addEventListener("pointerdown", () => { loadTrainStations().catch(() => { /* asked again by the search */ }); });          // the next search replaces the last one; the train stations are there when the address search is slow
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
  renderSwitch(element("directionSwitch"), design ? design.directions : DIRECTIONS, state.direction, (key) => { state.direction = key; switchesChanged(); });
  renderWhen();
  renderDaySlider();
  renderSwitch(element("kindOfDaySwitch"), [{ key: "now", label: "Now" }, ...KINDS_OF_DAY], nowPart() && !slidPart() ? "now" : state.kindOfDay, (key) => {
    if (key === "now") startNow(); else { if (slidPart()) beforeNow.kindOfDay = key; else endNow(); delete setAside.kindOfDay; state.kindOfDay = key; }
    renderDayparts(); switchesChanged();
  });
  let note = document.getElementById("nowNote");
  if (!note) { note = document.createElement("div"); note.id = "nowNote"; note.className = "note"; element("whenBox").after(note); }
  note.hidden = !nowPart() || Boolean(slidPart());
  note.textContent = nowPart() ? "Trips that set out between " + nowPart().hours[0] + ":00 and " + (nowPart().hours[0] + 1) + ":00 on an ordinary day (" + kindLabel(state.kindOfDay) + "). Delays, closures and holidays are not in it." : "";
  element("holidayNote").hidden = !hasOwnPlaces();
  renderSwitch(element("ticketSwitch"), design ? design.ticketModes : TICKET_MODES, state.ticketMode, (key) => { delete setAside.ticketMode; state.ticketMode = key; switchesChanged(); });
  renderTicketSwitch();
  const longer = element("longerChanges"); longer.checked = state.changeTime === "longer"; longer.onchange = () => { delete setAside.changeTime; state.changeTime = longer.checked ? "longer" : "usual"; switchesChanged(); };
  element("longerChangesRow").hidden = !hasOwnPlaces() && !longer.checked; element("longerChangesNote").hidden = !longer.checked;
  const across = element("acrossSwitch");
  across.hidden = !placeTimesReady() && !(acrossPlaces !== "average" && isSeveralOn(countedJobs.length));
  if (!across.hidden) renderSwitch(across, design ? design.acrossPlaces : ACROSS_PLACES, ACROSS_PLACES.some(({ key }) => key === acrossPlaces) ? acrossPlaces : "average", (key) => { acrossPlaces = key; wantsSuits = false; if (firstPlace) { firstPlace = null; mapView.setHere(here); } persist(); showValues(); renderSwitches(); });
  renderLongestAtGood();
  renderFilter();
}
// The map and the legend with another filter time, nothing else changed. place: the one whose slider moved.
function showFilter(place = null) {
  choicesHeld = filterChoices();
  const repaint = (how) => { const number = place ? placeRangesInForce().findIndex((one) => one.place === place) : -1; return place ? number >= 0 && regionMap.repaintPlaceAtStops(how, filterStops(), number) : regionMap.repaintAtStops(how, filterStops()); };
  try { renderFilter(); showValues(true); if (!canSortByStops() || !repaint({ colours: SHOWN_COLOURS, waitingNumber: waitingNumber() })) drawHexagons(true); else renderLegend(); } finally { choicesHeld = null; }
}
const canSortByStops = () => !suitsShown() && !isComparing();       // their colours do not follow the time alone
// Two handles on one track: two inputs of the browser, for the keyboard and for screen readers, each as wide as the track less one handle, so that the handles
// can stand side by side but never on each other. Pointers go to the track: it moves the handle that is nearer, so a finger need not hit one exactly.
function prepareTrack(track, both = [...track.querySelectorAll("input")]) {
  if (track.dataset.ready) return; track.dataset.ready = "yes"; let held = null;
  const knob = () => parseFloat(getComputedStyle(track).getPropertyValue("--knob")) || 18;
  const middleOf = (input) => { const box = input.getBoundingClientRect(), wide = knob(); return box.left + wide / 2 + Number(input.value) / Number(input.max) * (box.width - wide); };
  const moveTo = (x) => {
    const { input } = held, box = input.getBoundingClientRect(), wide = knob(), last = Number(input.max), wanted = Math.min(last, Math.max(0, Math.round((x - held.beside - box.left - wide / 2) / (box.width - wide) * last)));
    const other = Number(both[input === both[0] ? 1 : 0].value), at = input === both[0] ? Math.min(wanted, other) : Math.max(wanted, other);
    if (at !== Number(input.value)) { input.value = String(at); input.dispatchEvent(new Event("input", { bubbles: true })); }
  };
  // Handles that lie together at an end: whichever is touched, the one that can move is taken.
  track.addEventListener("pointerdown", (event) => {
    if (both[0].disabled || event.button || held) return;
    const x = event.clientX, areTogether = both[0].value === both[1].value, input = (areTogether && both[0].value === "0" ? false : areTogether && both[0].value === both[0].max ? true : Math.abs(x - middleOf(both[0])) < Math.abs(x - middleOf(both[1]))) ? both[0] : both[1], beside = x - middleOf(input);
    held = { input, pointer: event.pointerId, beside: Math.abs(beside) <= knob() / 2 + 6 ? beside : 0, startedAt: x, isMoving: event.pointerType === "mouse" };
    event.preventDefault(); track.setPointerCapture(event.pointerId); input.focus({ preventScroll: true }); track.classList.add("byPointer"); if (held.isMoving) moveTo(x);
  });
  // A finger that scrolls the page over the track changes nothing: it has to move sideways, or tap.
  track.addEventListener("pointermove", (event) => { if (!held || event.pointerId !== held.pointer) return; if (!held.isMoving && Math.abs(event.clientX - held.startedAt) > 3) held.isMoving = true; if (held.isMoving) moveTo(event.clientX); });
  track.addEventListener("pointerup", (event) => { if (held && event.pointerId === held.pointer) { moveTo(event.clientX); held = null; } });
  track.addEventListener("keydown", () => track.classList.remove("byPointer")); track.addEventListener("focusout", () => track.classList.remove("byPointer"));          // the ring around a handle is for the keyboard
  for (const name of ["pointercancel", "lostpointercapture"]) track.addEventListener(name, () => { held = null; });
}
// Puts the handles where they belong. Before that they have no knobs: in the middle they would look like a filter.
function setTrack(track, from, to, last, fromWords, toWords) {
  const [lower, upper] = track.querySelectorAll("input");
  for (const [input, value, words] of [[lower, from, fromWords], [upper, to, toWords]]) { input.dataset.set = ""; input.min = "0"; input.max = String(last); input.step = "1"; input.value = String(value); input.setAttribute("aria-valuetext", words); }
  track.style.setProperty("--from", String(from / last)); track.style.setProperty("--to", String(to / last)); track.classList.toggle("hasFrom", from > 0); track.classList.toggle("hasTo", to < last);
}
// The filter "Residents nearby": only tiles around which so many people live (residentsAround in settings.js; regionmap.js knows the steps of the tiles). Its track has one
// part per step of the scale; the handles stand before and behind the parts that pass. null: everything passes.
const RESIDENT_STEPS = residentsAround.steps;
function residentsInForce() {
  if (isComparing() || !regionMap || !regionMap.hasResidents) return null;
  const last = RESIDENT_STEPS.length, to = state.residentsTo ? RESIDENT_STEPS.findIndex((step) => step >= state.residentsTo) : last, upper = to < 0 ? last : to, from = Math.min(upper, RESIDENT_STEPS.filter((step) => step <= state.residentsFrom).length);
  return from || upper < last ? { from, to: upper } : null;
}
const residentsMark = (residents) => (residents ? "|residents " + residents.from + "-" + residents.to : "");
function residentsWords({ from, to }) {
  const count = (step) => step.toLocaleString("en"), lowest = from ? RESIDENT_STEPS[from - 1] : 0, highest = to < RESIDENT_STEPS.length ? RESIDENT_STEPS[to] : 0;
  return !lowest ? "under " + count(highest) + " residents" : !highest ? count(lowest) + " or more residents" : count(lowest) + " to " + count(highest) + " residents";
}
function renderResidents() {
  const section = element("residentsSection"); section.hidden = !regionMap || !regionMap.hasResidents; if (section.hidden) return;
  const track = element("residentsTrack"), [lower, upper] = track.querySelectorAll("input"), last = RESIDENT_STEPS.length, now = residentsInForce(), { from, to } = now || { from: 0, to: last }, isOff = isComparing() || !wantedJobs().length;
  prepareTrack(track); lower.disabled = upper.disabled = isOff; track.classList.toggle("isOff", isOff);
  setTrack(track, from, to, last, from ? "from " + RESIDENT_STEPS[from - 1].toLocaleString("en") + " residents" : "no fewest", to < last ? "under " + RESIDENT_STEPS[to].toLocaleString("en") + " residents" : "no most");
  const hasFailed = now && regionMap.state.residentsFailed, share = now && !hasFailed ? regionMap.shareBetween(mapView.box(0), rangeInForce() || { from: 0, to: 0 }) : null;
  element("residentsValue").textContent = hasFailed ? "could not be loaded" : !now ? "all" : residentsWords(now) + (share !== null && share < settings.hardlyAnyTiles ? share ? ": hardly any" : ": none here" : "");
  lower.oninput = upper.oninput = (event) => {
    const [low, high] = [Number(lower.value), Number(upper.value)], fromNow = event.target === lower ? Math.min(low, high) : low, toNow = event.target === lower ? high : Math.max(low, high);
    state.residentsFrom = fromNow ? RESIDENT_STEPS[fromNow - 1] : 0; state.residentsTo = toNow < last ? RESIDENT_STEPS[toNow] : 0;
    regionMap.retryResidents(); setLineBefore([], ""); persist(); setRestColourSoon(); showValues(); renderFilter();
  };
}
// The filter "Near a city of", a part of the new design. Its first slider is the size: only tiles in towns of such a size, from open country to the largest cities; suburbs grown together with a city count as part of it (townareas.js).
const TOWN_STEPS = townSizes.steps, townStep = (step) => TOWN_STEPS[step].toLocaleString("en");
function sizesSet() {
  const last = TOWN_STEPS.length, to = state.townTo ? TOWN_STEPS.findIndex((step) => step >= state.townTo) : last, upper = to < 0 ? last : to;
  return { from: Math.min(upper, TOWN_STEPS.filter((step) => step <= state.townFrom).length), to: upper };
}
function townsInForce() {
  if (!design || isComparing() || !regionMap || nearIsSet()) return null;
  const { from, to } = sizesSet(); return from || to < TOWN_STEPS.length ? { from, to } : null;
}
const townsMark = (towns) => (towns ? "|towns " + towns.from + "-" + towns.to : "");
const isTown = ({ from }) => TOWN_STEPS[from - 1] < 100000, cityOf = (sizes) => (isTown(sizes) ? "town" : "city") + " of " + townsBesideName(sizes);
const townsWords = (towns) => (!towns.to ? "in open country" : !towns.from ? "in open country or towns under " + townShort(towns.to) : "near a " + cityOf(towns));
// Beside the name of the slider: always one line, also in the narrow panel, so that the track stays where it is. That nothing fits here says the map (emptyHint).
const townShort = (step) => townStep(step).replace(",000,000", " million");
const townsBesideName = ({ from, to }) => (!to ? "open country only" : !from ? "under " + townShort(to) : townShort(from - 1) + (to < TOWN_STEPS.length ? "–" + townShort(to) : " or more"));
// Its second slider: how far it is by public transport to the nearest city of the sizes chosen above it. At rest, on the left, it stands for the city itself. Once it is moved, the size says which cities
// are meant and no longer where a tile has to lie; the minutes are worked out for five sizes (townSizes.bands), so the handles of the size then stop only at their borders.
// The parts of the track: 0 the city itself, then five minutes each, NEAR_END everything beyond 120.
const NEAR_LAST = 24, NEAR_END = 25, bandStarts = townSizes.bands.map((people) => TOWN_STEPS.indexOf(people) + 1), bandEnds = [...bandStarts.slice(1).map((start) => start - 1), TOWN_STEPS.length];
const nearestOf = (list, step) => list.reduce((best, one, at) => (Math.abs(one - step) < Math.abs(list[best] - step) ? at : best), 0);
const nearHandles = () => ({ from: state.nearFrom / 5, to: state.nearTo ? state.nearTo / 5 : state.nearFrom ? NEAR_END : 0 });
// It needs a size, and one of the towns the minutes are worked out for.
const nearCanBeSet = () => { const { from, to } = sizesSet(); return Boolean(regionMap && regionMap.hasNearCity && (from || to < TOWN_STEPS.length) && to >= bandStarts[0]); };
const nearIsSet = () => Boolean(design) && !isComparing() && nearCanBeSet() && nearHandles().to > 0;
function nearSizes() { const { from, to } = sizesSet(), first = nearestOf(bandStarts, from), last = Math.max(first, nearestOf(bandEnds, to)); return { first, last, from: bandStarts[first], to: bandEnds[last] }; }
function nearInForce() {
  if (!nearIsSet()) return null; const { from, to } = nearHandles(), sizes = nearSizes(); if (!from && to === NEAR_END) return null;      // any time: nothing is left out
  return { from, to: to - 1, bands: bandStarts.map((_, band) => band).slice(sizes.first, sizes.last + 1), sizes };
}
const nearMark = (near) => (near ? "|near " + near.bands.join() + " " + near.from + "-" + near.to : "");
const nearMinutes = ({ from, to }) => (!from ? "up to " + 5 * (to + 1) + " min" : to === NEAR_LAST ? "more than " + 5 * from + " min" : 5 * from + "–" + 5 * (to + 1) + " min");
const nearWords = (near) => nearMinutes(near) + " from a " + cityOf(near.sizes);
// On the card while the slider is set, also for a grey tile.
function nearLineOf(tile) {
  const near = nearInForce(), step = near && regionMap.nearAt(tile); if (!near || step === undefined) return ""; const town = regionMap.sizeOf(tile); if (town >= near.sizes.from && town <= near.sizes.to) return townLineOf(tile, true);
  return "Nearest " + cityOf(near.sizes) + ": " + (step === NEAR_LAST ? "over 120 min by public transport, or no connection" : (step ? 5 * step + "–" : "up to ") + 5 * (step + 1) + " min by public transport");
}
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
function renderNearCity() {
  const box = element("nearBox"); box.hidden = !regionMap.hasNearCity;
  const track = element("nearTrack"), [lower, upper] = track.querySelectorAll("input"), now = nearInForce(), isSet = nearIsSet(), { from, to } = isSet ? nearHandles() : { from: 0, to: 0 }, isOff = isComparing() || !wantedJobs().length || !nearCanBeSet();
  prepareTrack(track); lower.disabled = upper.disabled = isOff; track.classList.toggle("isOff", isOff);
  setTrack(track, from, to, NEAR_END, from ? "more than " + 5 * from + " minutes" : "from the city itself", !to ? "the city itself" : to === NEAR_END ? "any time" : "up to " + 5 * to + " minutes");
  element("nearValue").textContent = !isSet ? "In the city itself" : !now ? "Any time by public transport" : regionMap.state.nearFailed ? "could not be loaded" : capital(nearMinutes(now)) + " by public transport";
  const { from: least, to: most } = sizesSet(), hasSize = least || most < TOWN_STEPS.length;
  writeText(element("nearNote"), isSet ? "By day. Looks farther where bus times are missing." : !hasSize ? "Choose a size first, then how far from it." : !least ? "Under 500 people counts as open country." : "The city itself and suburbs that have grown together with it.");
  lower.oninput = upper.oninput = (event) => {
    const low = Number(lower.value), high = Number(upper.value), isLower = event.target === lower, first = isLower ? Math.max(0, Math.min(low, high - 1)) : low, end = isLower ? high : low ? Math.max(high, low + 1) : high;
    takeNear(5 * first, 5 * end); regionMap.retryNear(); regionMap.retryTowns(); setLineBefore([], ""); persist(); setRestColourSoon(); showValues(); renderFilter();
  };
}
// On the card while the filter is on, also for a grey tile: as which town the spot counts, and why. The names come with the first such tap.
let townNames = null;
function townLineOf(tile, isWanted = Boolean(townsInForce())) {
  if (!isWanted) return ""; const found = regionMap.townOf(tile); if (found === undefined) return ""; if (!found) return "Open country: in no town of " + TOWN_STEPS[0] + " people or more";
  if (!townNames) { townNames = []; import("./townlist.js").then((module) => module.everyTown()).then((towns) => { townNames = towns.filter((town) => town.people); if (state.selection) renderSelection(); }, () => { townNames = null; }); }
  const town = townNames && townNames[found.town], city = townNames && townNames[found.city]; if (!town) return "";
  const name = (one) => "<span translate=\"no\">" + escapeText(one.name) + "</span>";
  // The step of the slider, not a number: the source is several years old for some cities, and the step is all the filter goes by.
  const step = TOWN_STEPS.filter((one) => one <= city.people).length, size = (step ? townShort(step - 1) + (step < TOWN_STEPS.length ? "–" + townShort(step) : "") : "under " + townShort(0)) + " people" + (step === TOWN_STEPS.length ? " or more" : "");
  return town === city ? "In " + name(town) + ", " + size : name(town) + " has grown together with " + name(city) + ": counts as a city of " + size;
}
function renderTownSizes() {
  const section = element("townSection"); section.hidden = !design || !regionMap; if (section.hidden) return; renderNearCity();
  const near = nearIsSet() && nearSizes(), track = element("townTrack"), [lower, upper] = track.querySelectorAll("input"), last = TOWN_STEPS.length, now = near || townsInForce(), { from, to } = now || { from: 0, to: last }, isOff = isComparing() || !wantedJobs().length;
  prepareTrack(track); lower.disabled = upper.disabled = isOff; track.classList.toggle("isOff", isOff);
  setTrack(track, from, to, last, from ? "from " + townStep(from - 1) + " people" : "open country", to < last ? "under " + townStep(to) + " people" : "the largest cities");
  element("townValue").textContent = !now ? "any size" : !near && regionMap.state.townsFailed ? "could not be loaded" : townsBesideName(now);
  lower.oninput = upper.oninput = (event) => {
    const [low, high] = [Number(lower.value), Number(upper.value)]; let fromNow = event.target === lower ? Math.min(low, high) : low, toNow = event.target === lower ? high : Math.max(low, high);
    if (nearIsSet()) { const isLower = event.target === lower, first = nearestOf(bandStarts, fromNow), end = nearestOf(bandEnds, toNow), start = isLower ? Math.min(first, end) : first; if (fromNow || isLower) fromNow = isLower && fromNow < 2 ? 0 : bandStarts[start]; toNow = bandEnds[Math.max(start, end)]; }
    state.townFrom = fromNow ? TOWN_STEPS[fromNow - 1] : 0; state.townTo = toNow < last ? TOWN_STEPS[toNow] : 0;
    regionMap.retryTowns(); setLineBefore([], ""); persist(); setRestColourSoon(); showValues(); renderFilter();
  };
}
// The filter slider: one position per time that changes something, the last one lets everything pass. Its track shows
// the colours of the steps that pass at each position.
// Beside "Show tiles": the times chosen. Always one line, so that the legend never jumps.
function renderFilterValue() {
  const choices = filterChoices(), range = rangeInForce(); renderEmptyHint(range);
  writeText(element("filterValue"), choices.length < 2 ? "" : range ? rangeText(range) : regionMap && regionMap.range().hasGaps ? "all" : "all (up to " + timeText(choices[choices.length - 1]) + ")");
}
// No tile of the view passes: the map says so itself, with the way out.
function renderEmptyHint(range) {
  const hint = element("emptyHint"), words = filterWords(), share = words && !isComparing() && mapView && !mapView.map.isMoving() ? regionMap.shareBetween(mapView.box(0), range || noRange) : null; hint.hidden = share !== 0; if (hint.hidden) return;
  document.body.style.setProperty("--aboveLegend", Math.round(innerHeight - element("legend").getBoundingClientRect().top + 8) + "px");      // phones: the card never covers this spot
  if (!range || words !== rangeText(range)) { writeText(element("emptyHintText"), "Nothing here passes all your sliders."); return; }
  const { smallest, largest } = regionMap.range(), isNowhere = (range.to && smallest >= range.to) || largest < range.from, both = range.from && range.to ? (range.to < 60 ? range.from + " to " + timeText(range.to) : timeText(range.from) + " to " + timeText(range.to)) : "";
  writeText(element("emptyHintText"), "Nothing " + (isNowhere ? "" : "here ") + (both ? "within " + both : range.to ? "within " + timeText(range.to) : "takes " + timeText(range.from) + " or more") + ".");
}
function showAllTimes() { state.filterMinutes = state.filterFrom = 0; for (const key of ["residentsFrom", "residentsTo", "townFrom", "townTo", "nearFrom", "nearTo"]) state[key] = 0; for (const place of state.places) delete place.range; setLineBefore([], ""); persist(); setRestColourSoon(); showFilter(); }
// The colours of the steps that pass at each position of a slider, and the grey over what does not pass.
const restOfTrack = () => isNight ? "rgb(56 59 64 / 0.9)" : "rgb(" + partsOfColour(SHOWN_COLOURS[ALL_COLOURS.length]).join(" ") + " / 0.82)";
function trackOfChoices(choices) {
  const colourOfEnd = (end) => { const step = FIELD_ENDS.findIndex((fieldEnd) => fieldEnd >= end); return ALL_COLOURS[step < 0 ? FIELD_ENDS.length : step]; };   // beyond the last border: the last step
  const runs = [];                                                                   // neighbouring stops of one colour form one stretch of the track
  choices.forEach((end, number) => { const colour = colourOfEnd(end), last = runs[runs.length - 1]; if (last && last.colour === colour) last.to = number + 1; else runs.push({ colour, from: number, to: number + 1 }); });
  return choices.length < 2 ? greyNotYet() : "linear-gradient(to right, " + runs.map((run) => run.colour + " " + (100 * run.from / choices.length).toFixed(2) + "% " + (100 * run.to / choices.length).toFixed(2) + "%").join(", ") + ")";
}
// The slider of a place stands under its name: the same handles, times and colours as "Show tiles", for this one trip.
// All of them behind one button, closed at first; what is set keeps working, and the closed button says how many.
let showsPlaceRanges = false;
const rangeRows = new Map();
function rangeRowOf(place, index) {
  const row = document.createElement("div"), track = document.createElement("div"), value = document.createElement("span"), way = state.direction === "to" ? "to" : "from"; row.className = "placeRange"; track.className = "rangeTrack"; value.className = "quietText";
  for (const [end, isLower] of [["Shortest", true], ["Longest", false]]) {
    const input = document.createElement("input"); input.type = "range"; input.setAttribute("aria-label", end + " trip " + way + " place " + (index + 1)); track.append(input);      // without the name, which a translating browser would take for words; it stands above
    input.oninput = () => {
      const steps = placeSteps(place), [lower, upper] = track.querySelectorAll("input"); if (!steps) return;
      const range = { ...noRange, ...place.range }, from = Math.min(Number(lower.value), Number(upper.value)), to = Math.max(Number(lower.value), Number(upper.value));
      if (isLower) range.from = from ? steps.choices[from - 1] : 0; else range.to = to >= steps.last ? 0 : steps.choices[to];
      if (range.from || range.to) place.range = range; else delete place.range;
      setLineBefore([], ""); persist(); setRestColourSoon(); showFilter(place);
    };
  }
  row.append(track, value); prepareTrack(track); rangeRows.set(place, { row, track, value }); return row;
}
function renderPlaceRanges() {
  const button = element("placeRangesButton"), count = placeRangesInForce().length; button.hidden = !offersPlaceRanges(); button.setAttribute("aria-expanded", String(showsPlaceRanges)); writeText(button, (design ? "Limit each place separately" : "One slider for each place") + (count ? " · " + count + " set" : "") + (design ? showsPlaceRanges ? " ▲" : " ▼" : ""));
  button.onclick = () => { showsPlaceRanges = !showsPlaceRanges; renderPlaceRanges(); };
  for (const [place, { row, track, value }] of rangeRows) {
    if (!row.isConnected) { rangeRows.delete(place); continue; }
    row.hidden = !showsPlaceRanges || !offersPlaceRanges() || !countedJobOf(place); if (row.hidden) continue;
    const steps = placeSteps(place), range = rangeOfSteps(steps, place.range || noRange), choices = steps ? steps.choices : []; track.classList.toggle("isOff", !steps); for (const input of track.querySelectorAll("input")) input.disabled = !steps;
    if (steps) { const { from, to, last } = steps; setTrack(track, from, to, last, from ? "from " + timeText(choices[from - 1]) : "no shortest time", to < last ? "up to " + timeText(choices[to]) : "no longest time"); }
    track.style.setProperty("--rest", restOfTrack()); track.style.setProperty("--track", steps ? trackOfChoices(choices) : greyNotYet()); writeText(value, range ? rangeText(range) : "any time");
  }
}
// All filters in words, or "": "within 2 h, Köln within 1 h 30".
const placeRangeWords = () => { const ranges = placeRangesInForce(); return ranges.length > 2 ? ranges.length + " places limited" : ranges.map((one) => sharedName(one.place) + " " + rangeText(one)).join(", "); };
const filterWords = () => [[rangeInForce() && rangeText(rangeInForce()), placeRangeWords()].filter(Boolean).join(", "), residentsInForce() && residentsWords(residentsInForce()) + " nearby", townsInForce() && townsWords(townsInForce()), nearInForce() && nearWords(nearInForce())].filter(Boolean).join(" and ");
function renderFilter() {
  renderTownListRow(); renderOpenUpRow();
  renderPictureButton();
  prepareTrack(element("filterTrack")); renderPlaceRanges();
  const slider = element("filterSlider"), lower = element("filterFrom"), track = element("filterTrack"), choices = filterChoices(), steps = filterSteps(), isOff = choices.length < 2;
  slider.disabled = lower.disabled = isOff; track.classList.toggle("isOff", isOff);
  // The row is hidden without places. While a new result is awaited it stays, grey, so that the legend does not shrink and grow again.
  slider.closest(".filterRow").classList.toggle("isEmpty", isOff && (heldBack || !wantedJobs().length));
  // Its handles wait where they were.
  if (!isOff || !wantedJobs().length) {
    const last = Math.max(1, choices.length - 1), to = steps ? steps.to : last, from = steps ? steps.from : 0;
    setTrack(track, from, to, last, from ? "from " + timeText(choices[from - 1]) : "no shortest time", to < last ? "up to " + timeText(choices[to]) : "no longest time");
  }
  track.style.setProperty("--rest", restOfTrack());
  track.style.setProperty("--track", trackOfChoices(choices));
  if (suitsShown() && choices.length > 1) track.style.setProperty("--track", "#8f8e88");       // travel-time colours below the names would be taken for theirs
  renderFilterValue();
  renderResidents(); renderTownSizes();
  if (regionMap) renderStatus();
  slider.oninput = lower.oninput = (event) => {
    const now = filterChoices(), last = now.length - 1; if (last < 1) return;
    // The handle that moves stops at the other one.
    if (event.target === lower) { const at = Math.min(Number(lower.value), Number(slider.value)); state.filterFrom = at ? now[at - 1] : 0; } else { const at = Math.max(Number(slider.value), Number(lower.value)); state.filterMinutes = at >= last ? 0 : now[at]; }
    setLineBefore([], ""); persist(); setRestColourSoon(); showFilter();
  };
}
// "Save as picture": a button under "Show". Only a finished map becomes a picture, so that none goes round with half of its colours.
function renderPictureButton() {
  let row = element("pictureRow");
  if (!row) {
    row = document.createElement("div"); row.id = "pictureRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="pictureButton" class="quiet">Save as picture</button> <span class="note" id="pictureWords"></span> <div id="pictureNote" class="note" role="status"></div>';
    element("showSection").append(row); element("pictureButton").onclick = savePicture;
  }
  writeText(element("pictureWords"), "The picture shows your " + (state.places.length === 1 || placeAlone() ? "place with its name" : "places with their names") + " and where on the map.");
  row.hidden = !state.places.length;
}
// What the visitor copies or saves may name every place as the list does: no house numbers, and for "My location" the town.
const nameToShare = (name, near) => { const short = withoutNumber(name, near); return !short || /\u00b0/.test(short) ? "a chosen point" : short; };
const needsTown = (place) => place.name === "My location" || /\u00b0/.test(place.name || "");
// The name others get: as in the list, without a house number; only "My location" and bare coordinates become the town.
const sharedName = (place) => (place.of && place.of.length > 1 ? joinNames(place.of.map(sharedName)) : needsTown(place) ? nearestTownTo(place.tile) : nameToShare(place.name || "Place", place.near || undefined));
const townsToShare = async (places) => { if (!towns && places.some(needsTown)) { loadTowns(); await townsLoading; } };
// The list knows the middle of a town, not its edge: within 3 km (large cities: 5 km) a spot counts as in it.
function nearestTownTo(tile) {
  if (!towns) return "a chosen point";
  const [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7), narrower = Math.cos(latitude * Math.PI / 180); let best = { distance: Infinity };
  towns.forEach((list, isTown) => list.forEach((one) => { const distance = Math.hypot((latitude - one.latitude) * 111.2, (longitude - one.longitude) * 111.2 * narrower); if (distance < best.distance) best = { distance, name: one.name, reach: isTown ? 3 : 5 }; }));
  return best.distance > 100 ? "a chosen point" : (best.distance < best.reach ? "" : "near ") + best.name;
}
// In a title, two of the same name carry the numbers of their markers.
const namesForTitle = (names) => names.map((name, number) => (names.indexOf(name) !== names.lastIndexOf(name) ? name + " (" + (number + 1) + ")" : name));
// Paper shows the words of the page: in them every name that belongs to the visitor is replaced by the one for others.
function wordsToShare(text) {
  const pairs = [...state.places, state.selection, here, firstPlace, tappedBefore].filter((one) => one && one.name).flatMap((one) => { const name = String(one.name), short = shortNameOf(name);
    return needsTown(one) || one.of && one.of.length > 1 ? [[name, sharedName(one)]] : [name, rowNameOf({ tile: one.tile, name }), short, short.split(",")[0]].map((part) => [part, nameToShare(part, one.near || undefined)]); });
  for (const [from, to] of pairs.filter(([from, to]) => from && from !== to).sort((one, other) => other[0].length - one[0].length)) text = text.replaceAll(from, () => to);
  return text;
}
// Title and first lines of a picture or a poster; without house numbers (sharedName).
function titleToShare(shown) {
  const names = shown.map(sharedName), inTitle = namesForTitle(names), last = inTitle[names.length - 1];
  const who = names.length === 1 ? last : names.length <= 4 ? inTitle.slice(0, -1).join(", ") + " and " + last : names.length + " places";
  const title = secondShown() ? "How long " + (state.direction === "to" ? "to " : "from ") + who + " with a second meeting place beside " + sharedName(firstPlace) : suitsShown() ? "Whom does it suit best? " + (state.direction === "to" ? "To " : "From ") + who : (longestShown() ? "Longest trip " : "How long ") + (state.direction === "to" ? "to " : "from ") + who, day = KINDS_OF_DAY.find((kind) => kind.key === state.kindOfDay).label;
  const hours = state.activeDaypart < 0 ? (hoursAreOwn() ? "average over " + (hoursInWords() || "hours chosen for this picture") : nightIsApart() ? "average over the day, except nights" : "average over all hours") : "average: " + inTime(state.dayparts[state.activeDaypart].name) + (hoursAreOwn() ? ", " + (hoursInWords() || "with hours chosen for this picture") : "");
  const lines = ["By public transport, door to door, with walking and waiting. " + day + ", " + hours + tripsMeant() + "."];
  if (secondShown()) lines.push("Each colour: the average if the second meeting place were there and everybody went to the quicker of the two."); else if (suitsShown()) lines.push("Each colour: the place with the shortest trip. Strong: another trip takes more than twice as long. Pale: all take about equally long."); else if (names.length > 1 && !longestShown()) lines.push(new Set(shown.map((place) => place.weight)).size > 1 ? "Each colour: the average of these trips, some count more." : "Each colour: the average of these " + names.length + " trips.");
  if (longestShown() && !suitsShown()) lines.push("Each tile shows the time of whoever travels longest.");
  const range = rangeInForce(); if (range) lines.push("Only tiles " + (range.from ? "from " : "") + rangeText(range).replace(/ or more$/, "") + ".");
  const residents = residentsInForce(); if (residents) lines.push("Only tiles with " + residentsWords(residents) + " within " + residentsAround.radius + " km."); if (townsInForce()) lines.push("Only tiles " + townsWords(townsInForce()) + "."); if (nearInForce()) lines.push("Only tiles " + nearWords(nearInForce()) + " by public transport.");
  for (const one of placeRangesInForce()) lines.push("Only tiles " + (one.from ? "" : "within ") + (one.from ? rangeText(one) : timeText(one.to)) + " " + (state.direction === "to" ? "to " : "from ") + sharedName(one.place) + ".");
  if (lineBeforeText && lineBeforeText !== BEFORE_TOO_SMALL) lines.push(lineBeforeText + ".");
  return { names, inTitle, title, lines };
}
async function savePicture() {
  const note = element("pictureNote"), button = element("pictureButton"); note.textContent = "";
  if (!hasValues() || !regionMap.state.isDone || countedJobs.length < wantedJobs().length) { note.textContent = "Still calculating. Try again when the map is finished."; return; }
  if (isComparing()) { note.textContent = "End the comparison first."; return; }
  button.disabled = true;
  try {
    const { makePicture, handOver } = await import(new URL("picture.js", import.meta.url).href), shown = placeAlone() ? [placeAlone()] : [...state.places]; await townsToShare([...shown, ...state.places, ...(firstPlace ? [firstPlace] : [])]);
    renderFront(); for (let turn = 0; turn < 40 && frontNext; turn++) await new Promise((resolve) => setTimeout(resolve, 100));      // its words with the town, which may have come just now
    const { names, inTitle, title, lines } = titleToShare(shown);
    const ranges = suitsShown() ? suitNames().map((name, number) => ({ label: inTitle.length === suitNames().length ? inTitle[number].split(",")[0] : wordsToShare(name), borders: [], colours: SUIT_COLOURS[number] })) : [...COLOUR_RANGES, { label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }], made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    // Far out the rings with their names, as on the map; close up the map shows only the traced tile, so the picture writes the names itself.
    dotsAreShared = true; const isRinged = mapView.map.getZoom() < settings.placeDotZoom && await mapView.setPlaceDots(ringsOf(shown, inTitle).filter(Boolean), true);
    const blob = await byDaylight(() => makePicture({ map: mapView.map, isRinged, places: shown.map((place, number) => { const [latitude, longitude] = tiles.point(place.tile); return { latitude: latitude / 1e7, longitude: longitude / 1e7, name: names[number] }; }), title, lines, ranges,
      tileStrength: settings.hexagonOpacity,
      credits: ["Make a map like this for your own " + (names.length > 1 ? "places" : "place") + ": " + (location.host + location.pathname).replace(/\/(index\.html)?$/, ""), "Estimates from published timetables; made on " + made, "Map © OpenStreetMap contributors, OpenFreeMap © OpenMapTiles", sourcesText()] }));
    await handOver(blob, "travel-times.png");
  } catch (error) { note.textContent = "That did not work here. A screenshot does it too."; } finally { button.disabled = false; dotsAreShared = false; dotsShown = ""; renderPlaceDots(); }
}
// "Poster or 3D print", behind "⋯" (takeaway.js, loaded when pressed). Only finished times go along, with the filters and the names as in the picture. note: says why not; onOpen: the frame is there; onClose: it is gone.
async function openTakeawayBox({ note, onOpen, onClose }) {
  const problem = () => (example || !state.places.length || !hasValues() ? "Choose a place first." : isComparing() ? "Go back to the travel times first." : secondShown() ? "Take away the second meeting place first." : suitsShown() ? "Choose the average or the longest trip under “How?” first." : ""); note.textContent = problem(); if (note.textContent) return;
  // The names of the background map; it knows its towns by importance. Without it, the page's own list.
  const mapNames = () => { const { map } = mapView, layer = map.getStyle().layers.find((one) => one["source-layer"] === "place"), seen = new Map(); if (!layer) return [];
    for (const { properties, geometry } of map.querySourceFeatures(layer.source, { sourceLayer: "place" })) { const name = properties["name:latin"] || properties.name_en || properties.name, order = ["city", "town", "village"].indexOf(properties.class); if (name && order >= 0 && geometry.type === "Point") seen.set(name + geometry.coordinates.map((one) => one.toFixed(1)), { name, longitude: geometry.coordinates[0], latitude: geometry.coordinates[1], order: 100 * order + (properties.rank || 99) }); }
    return [...seen.values()].sort((one, other) => one.order - other.order); };
  const borders = () => { const { map } = mapView, layer = map.getStyle().layers.find((one) => one["source-layer"] === "boundary"); if (!layer) return [];
    return map.querySourceFeatures(layer.source, { sourceLayer: "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]] }).flatMap(({ geometry }) => (geometry.type === "LineString" ? [geometry.coordinates] : geometry.type === "MultiLineString" ? geometry.coordinates : [])); };
  const townsOf = async () => { if (!towns) { loadTowns(); await townsLoading; } return towns ? towns.flatMap((list, isTown) => list.map((one) => ({ name: one.name, latitude: one.latitude, longitude: one.longitude, isCity: !isTown }))) : []; };
  const shownTimeAt = (tile) => { const time = valueAt(tile, "settled"); if (time === null) return null; if (!passes(time, rangeInForce())) return undefined; const isIn = regionMap.passesAll(tile); return isIn === null ? null : isIn ? time : undefined; };
  try {
    const { openTakeaway } = await import(new URL("takeaway.js", import.meta.url).href);
    onOpen(); openTakeaway({ map: mapView.map, problem, isComplete: () => regionMap.state.isDone && !refreshWaits && countedJobs.length >= wantedJobs().length, onClose,
      timeAt: (latitude, longitude, tile) => { if (!(tile >= 0)) return tiles.isKnownAt(latitude, longitude) ? undefined : null; return shownTimeAt(tile); }, tileAt: (latitude, longitude) => tiles.at(latitude, longitude), bring: (points) => tiles.bring(points),
      towns: townsOf, mapNames, borders,
      words: async () => {
        const shown = placeAlone() ? [placeAlone()] : [...state.places]; await townsToShare(shown); const { names, title, lines } = titleToShare(shown);
        return { title, lines, places: shown.map((place, number) => { const [latitude, longitude] = tiles.point(place.tile); return { latitude: latitude / 1e7, longitude: longitude / 1e7, name: names[number] }; }), colours: ALL_COLOURS, ends: FIELD_ENDS, ranges: [...COLOUR_RANGES, { label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }], noColour: rangeInForce() || placeRangesInForce().length || residentsInForce() || townsInForce() || nearInForce() ? "sea, or left out by the filters" : "sea, or a country without timetables here",
          address: (location.host + location.pathname).replace(/\/(index\.html)?$/, ""), made: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), sources: sourcesText() };
      } });
  } catch (error) { console.error(error); note.textContent = "That could not be loaded. Try again with a connection."; }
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
  const jobs = wantedJobs(); row.hidden = !isOn || jobs.length !== 1 || !hasValues() || isComparing() || Boolean(slidPart()); if (row.hidden) return;
  writeText(element("openUpButton"), "How quickly " + shortNameOf(nameOfJob(jobs[0])) + " opens up"); openUpSoon();
}
async function pressOpenUp() {
  showsOpenUp = !showsOpenUp; element("openUpBox").hidden = !showsOpenUp; element("openUpButton").setAttribute("aria-expanded", String(showsOpenUp)); if (!showsOpenUp) return;
  try { openUp = openUp || await import("./openup.js"); renderOpenUp(); } catch (error) { console.error(error); writeText(element("openUpText"), "That did not load. Close it and open it again."); }
}
function renderOpenUp() {
  const [job] = wantedJobs(); if (!openUp || !showsOpenUp || !job || element("openUpRow").hidden) return;
  const found = regionMap.residentsWithin(EVERYWHERE, openUp.CURVE), country = keyOfTile(job.tile); if (!found) return;
  const isUsual = state.direction === "from" && state.kindOfDay === "weekday" && state.ticketMode === "all" && state.changeTime === CHANGE_TIMES[0].key && state.activeDaypart < 0 && !hoursAreOwn();
  if (!found.isDone) setTimeout(openUpSoon, 600);       // the page tells of nothing it works out outside the view
  openUpNow = { ...found, country: isUsual ? country : "", name: shortNameOf(nameOfJob(job)), inCountry: country === HOME_KEY ? "Germany" : country ? countryNames([country]) : "", isUsual }; drawOpenUp();
}
function drawOpenUp() {
  const now = openUpNow; if (!now) return; const isWaiting = !now.isDone, hasRange = Boolean(now.country && openUp.usualReach(now.country, openUpMinutes));
  element("openUpPicture").hidden = element("openUpSlider").hidden = isWaiting; element("openUpSlider").value = openUpMinutes;
  if (isWaiting) { writeText(element("openUpText"), "Still counting the residents: " + now.ready + " of " + now.regions + " areas…"); writeText(element("openUpNote"), "The page works out the ground outside your view last. Zooming out speeds it up."); return; }
  const words = openUp.openUpWords(now.people, openUpMinutes, now.country, now.name, now.inCountry, state.direction === "from"); writeText(element("openUpText"), words); element("openUpSlider").setAttribute("aria-valuetext", words);
  writeHtml(element("openUpPicture"), openUp.openUpPicture(now.people, openUpMinutes, hasRange ? now.country : ""));
  writeText(element("openUpNote"), (hasRange ? "Blue: " + now.name + ". Grey: the middle half of two dozen homes drawn by lot in " + now.inCountry + (now.country === "france" ? ", without the city networks of Paris and Lyon" : "") + ". " : now.isUsual ? "" : "The usual range is known only for trips from a place, Mon–Thu, all hours, every ticket, usual change times. ") + "Counted from one tile in seven, so it can be a fifth off. Each line is ten times the one below. Only the countries on this map count.");
}
// The list of towns (townlist.js): each town whose tile is coloured on the map in view, whatever greys the others out. It follows the map, the filters and the choices above it.
let townList = null, showsTownList = false;           // { module, towns, table, rows } once it was opened for the first time
let townListTimer = 0, townListTurn = 0;
const townListSoon = () => { if (!townListTimer) townListTimer = setTimeout(() => { townListTimer = 0; renderTownList(); }, 250); };
// Far out a tile stands for its neighbours: no single minutes.
const aboutText = (minutes) => "about " + timeText(minutes < 60 ? Math.max(5, Math.round(minutes / 5) * 5) : Math.round(minutes / 10) * 10);
const measureHeading = () => (longestShown() ? "Longest trip" : "Average trip");
function renderTownListRow() {
  const row = element("townListRow"); row.hidden = !hasValues() || isComparing(); if (!row.hidden && showsTownList) townListSoon();
}
async function openTownList() {
  const box = element("townListBox"), button = element("townListButton"); showsTownList = !showsTownList; box.hidden = !showsTownList; button.setAttribute("aria-expanded", String(showsTownList)); button.textContent = showsTownList ? "Close the list of towns" : "List of towns"; if (!showsTownList) return;
  try {
    if (!townList) {
      writeText(element("townListNote"), "Loading the towns…"); const module = await import("./townlist.js"), towns = await module.everyTown();
      if (!townList) { townList = { module, towns, rows: [], table: module.townTable(element("townListTable"), (value, isAbout) => (value !== value ? "no connection" : isAbout ? aboutText(value) : timeText(Math.round(value)))) }; mapView.map.on("moveend", () => { if (showsTownList) townListSoon(); }); }
    }
    renderTownList(); townsToShare(state.places);
  } catch (error) { console.error(error); writeText(element("townListNote"), "The towns did not load. Close the list and open it again."); }
}
async function renderTownList() {
  if (!townList || !showsTownList || !hasValues() || isComparing()) return;
  const turn = ++townListTurn, bounds = mapView.map.getBounds(), west = bounds.getWest(), east = bounds.getEast(), south = bounds.getSouth(), north = bounds.getNorth(), range = rangeInForce(), heading = measureHeading(), unknown = [];
  // The town's own small tile decides wherever its value is known. Far out the map may only have the large tile around it: then the time is only about right, and says so.
  const rowOf = (town) => {
    if (!(town.latitude >= south && town.latitude <= north && town.longitude >= west && town.longitude <= east)) return null;
    if (town.tile < 0) { if (!tiles.isKnownAt(town.latitude, town.longitude)) { unknown.push([town.latitude, town.longitude]); return undefined; } town.tile = tiles.at(town.latitude, town.longitude); if (town.tile < 0) return null; }
    const own = regionMap.wholeValueAt(town.tile), isAbout = own === null, value = isAbout ? regionMap.wholeValueAt(town.tile, "whole") : own; if (value === null) return undefined;
    return passes(value, range) && regionMap.passesPlaces(town.tile, isAbout ? "whole" : false) && regionMap.passesResidents(town.tile) ? { value, isAbout } : null;
  };
  const found = await townList.module.rowsOf(townList.towns, rowOf, () => turn === townListTurn && showsTownList); if (!found || turn !== townListTurn) return;
  // Far out a phone does without the exact tiles; the list needs them.
  if (unknown.length) tiles.bring(unknown).then(townListSoon, () => {});
  const { rows, missing } = found, isWaiting = missing > 0 || !regionMap.state.isDone; Object.assign(townList, { rows, heading }); townList.table.show(rows, heading);
  writeText(element("townListNote"), (isWaiting ? "Still calculating: the list is not complete yet. " : "") + (rows.length ? rows.length.toLocaleString("en") + (rows.length === 1 ? " town" : " towns") + (filterWords() ? " in the coloured tiles" : "") + " on the part of the map you see. Time " + (state.direction === "to" ? "from" : "to") + " the town centre." + (rows.some((row) => row.isAbout) ? " “About”: zoom in for the exact time." : "") : isWaiting ? "" : "No town in a coloured tile on the part of the map you see."));
  element("townListTable").hidden = element("townListCopy").hidden = !rows.length;
}
// The first line of the copy: what the times are. A few places by name, a long list by its number.
function wordsOfTownList() {
  const shown = placeAlone() ? [placeAlone()] : state.places, names = namesForTitle(shown.map(sharedName)), who = names.length > settings.placesNamedPerTile ? names.length + " places" : names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0];
  return townList.heading + (state.direction === "to" ? " to " : " from ") + who + " by public transport, door to door, " + viewToShare();
}
async function copyTownList() {
  await townsToShare(state.places);
  const button = element("townListCopy"), text = wordsOfTownList() + "\n" + townList.module.textOf(townList.rows, townList.heading), say = (words) => { button.textContent = words; clearTimeout(copyTownList.timer); copyTownList.timer = setTimeout(() => { button.textContent = "Copy for a spreadsheet"; }, 2500); };
  try { await navigator.clipboard.writeText(text); say("Copied"); return; } catch (error) { /* no clipboard: through a marked field */ }
  const field = document.createElement("textarea"); field.value = text; field.style.cssText = "position:fixed;opacity:0"; document.body.append(field); field.select(); const isCopied = document.execCommand("copy"); field.remove(); button.focus(); say(isCopied ? "Copied" : "Copying did not work");
}
function switchesChanged() { if (example && finderNoteText.startsWith("An example:")) showFinderNote(exampleNote(), true); persist(); renderSwitches(); renderLists(); refreshAfterThisFrame(); }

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
// The additional sets: the averages of the start map were calculated without them.
const startMapSets = () => [...new Set([HOME_KEY, ...(countries ? countries.keys : [])].flatMap((key) => setsOf(key).map((set) => escapeText(set.name))))].join(" and ");
function allCredits() {
  const ofCountries = [["Germany", GERMAN_CREDITS], ...(countries ? countries.keys : []).map((key) => { const country = countryIndex.countries[key]; return [country.name.replace(/^the /, "The "), "timetable " + linkText(country.timetable) + ", residents " + linkText(country.residents_source) + setCredits(key)]; })];
  const sortName = ([name]) => name.replace(/^The /, "");
  ofCountries.sort((first, second) => sortName(first).localeCompare(sortName(second), "en"));
  return CREDITS + ofCountries.map(([name, text]) => "<br><b>" + escapeText(name) + "</b>: " + text).join("") + (regionMap && regionMap.index.startMap ? "<br><b>Map before the first place</b>: averages calculated from all timetables, walking paths and residents named here" + (startMapSets() ? ", without those of " + startMapSets() : "") + "." : "");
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
    "<b>School holidays are not covered</b> by any kind of day. Delays, disruptions and on-demand booking rules are not either. If every tenth trip were cancelled, a typical trip would take about 3% longer (tried with Germany's timetable); where a whole line stops, it can be over an hour." +
    (missingNeighbours(countryIndex).length ? "<br><br>Near a neighbouring country that is not on the map, times can be too long, because its timetable is missing: " + escapeText(missingNeighbours(countryIndex).join(", ").replace(/, ([^,]+)$/, " and $1")) + "." : "") +
    (countries ? " Residents are a census count in Germany and an estimate elsewhere.<br><br>Across a border, stops that both timetables know are treated as one and trips they both hold as one trip. Where two timetables do not fit together with certainty, the change is left out, so a time can be too long but not too short for that reason." : "") + "<br><br>";
}
function renderAbout() {
  element("aboutText").innerHTML = "<b>Travel Times</b> shows travel times by public transport and on foot, door to door, between your places and every tile of the map (" + tiles.count.toLocaleString("en") + " hexagons: about 0.1 km² where people live, 0.7 km² elsewhere). " +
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
  if (design) {                                          // under the colours; its words say what happens next
    const [strong, more] = text === "There is no connection at the moment." ? ["No connection at the moment.", "The map goes on by itself when it is back."] : text === "This map has been updated. Reload the page." ? ["This map has been updated.", ""] : [(/^.*?\.(?= |$)/.exec(text) || [text])[0], text.replace(/^.*?\.(?: |$)/, "")];
    lasting = text ? { strong, more, isBad: Boolean(isFailure) && !siteHasChanged, label: "", run: null } : null; note.hidden = true; if (text && isFailure && finderNoteText === NO_BACKGROUND) showFinderNote("");
    if (legendTitleText) renderLegend(); design.draw(); return;
  }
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
// Where the visitor was in this tab: the view and the open card, for a reload (phones reload pages by themselves when they
// need the memory) and for the way back from another page. The browser forgets it with the tab; a new visit starts with the overview.
let viewIsKept = false;
function keepView() {
  if (!viewIsKept || guided) return;
  const { lng, lat } = mapView.map.getCenter(), { selection } = state;
  try { sessionStorage.setItem(settings.storageKey + "-view", JSON.stringify({ address: location.hash, center: [lng, lat], zoom: mapView.map.getZoom(), card: selection && [selection.latitude, selection.longitude, selection.named ? selection.name : ""] })); } catch (error) { /* without storage a reload shows the overview */ }
}
function keptView() {
  try {
    const kept = JSON.parse(sessionStorage.getItem(settings.storageKey + "-view"));
    return kept && kept.address === location.hash && Number.isFinite(kept.zoom) && kept.center.length === 2 && kept.center.every(Number.isFinite) ? kept : null;
  } catch (error) { return null; }
}
let startedAgain = null;                         // when the page has just started again without a set: { keys, view }
let startingAgain = null;                        // the attempt to do so, once in the life of the page
function renderStartNote() {
  const failed = regionMap && regionMap.state.failure ? setsInFailure(countryIndex, regionMap.state.failure) : [];
  if (failed.length && !startingAgain) { persist(); const { lng, lat } = mapView.map.getCenter(); startingAgain = startWithoutSets(countryIndex, failed, { center: [lng, lat], zoom: mapView.map.getZoom() }).then((isStarting) => { if (!isStarting) { startingAgain = "not possible"; renderStartNote(); } }); }
  if (failed.length && startingAgain !== "not possible") return;
  if (regionMap && regionMap.state.failure) { askWhetherConnected(); showFailure(regionMap.state.failure); if (design) { lasting.run = tryAgainButton().onclick; return; } const again = tryAgainButton(); again.id = "tryAgain"; again.className = ""; document.getElementById("tryAgain").replaceWith(again); return; }
  const isSlow = pageTrickles || Boolean(regionMap && regionMap.state.isTrickling);
  // An additional set whose files are missing: the page goes on without it, but not without a word.
  const missing = countryIndex ? countryIndex.sets.filter((set) => countryIndex.setsLeftOut.has(set.key)) : [];
  showStartNote(isSlow ? "The connection is very slow at the moment. The page goes on loading." : missing.length ? "The timetables of " + missing.map((set) => set.name).join(" and ") + " could not be loaded, so trips with them are missing and times there can be too long." : "");
  if (isSlow || missing.length) addTryAgain();
}
function addTryAgain() {
  if (design) { Object.assign(lasting, { label: siteHasChanged ? "Reload" : "Try again", run: () => globalThis.travelTimesAnew() }); design.draw(); return; }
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
  button.type = "button"; button.className = "quiet"; button.textContent = siteHasChanged ? "Reload" : "Try again"; button.onclick = () => { if (triedAgain || siteHasChanged) { if (button) button.disabled = true; globalThis.travelTimesAnew(); return; } triedAgain = true; goOnAfterFailure(); };
  return button;
}

// ---------------------------------------------------------------------------------------------------------------------
// Start

const NO_BACKGROUND = "The background map is not answering. Everything else works; search for a place to find your way.";
// What newdesign.js needs of this page, read at the moment it asks.
function designParts() {
  return { state, element, narrowScreen, roomChanged, askSaved: renderStoredNote, takeAway: openTakeawayBox, print: printPage, noteIsRead: () => { if (strip && !guided && !strip.isBusy && strip.keys.length === 1) { strip = null; renderStrip(); } }, map: () => mapView && mapView.map, shortNameOf, openList: openListText, isLongest: longestShown, isHeldBack: () => heldBack, isExample: () => Boolean(example), counted: () => wantedJobs().length, hasTimes: hasValues, message: messageNow, away: () => state.awayPlaces, removeAway: (place) => { state.awayPlaces = state.awayPlaces.filter((one) => one !== place); placesChanged(); }, countsNothing: () => !example && state.places.length > 0 && !heldBack && (!wantedJobs().length || !hourShares(state.dayparts, state.activeDaypart)), asksMore: () => suitsShown() || secondShown(), isPlain: () => !isComparing() && !placeAlone() && !example && !showsStartMap(),
    lists: designLists, range: rangeInForce, rangeText, timeText, filterWords, restColour: () => asOnMap(SHOWN_COLOURS[ALL_COLOURS.length]), hoursAreOwn: () => !whenAside, picker: () => picker, removeAll: removeAllPlaces,
    countries: () => (countryIndex ? [["Germany", HOME_KEY], ...Object.entries(countryIndex.countries).map(([key, { name }]) => [name.replace(/^the /, "The "), key])] : []), gaps: KNOWN_GAPS, countryAt: (latitude, longitude) => { const tile = tiles ? tiles.at(latitude, longitude) : -1; return tile >= 0 ? keyOfTile(tile) : ""; } };
}
async function start() {
  globalThis.travelTimesRuns = true;                 // the loader in index.html looks for it: this file is there to its end
  readTrials(); if (trialChoice("newdesign") === "on") design = await (await import("./newdesign.js")).createDesign(designParts()); else designStands(); if (design) { storyPage = storyParts(); story = (await import("./storycard.js")).createStory(storyPage); } if (design && ON_TRIAL.length && document.getElementById("trialNote")) try { trials = (await import("./trials.js")).createTrials(trialParts(), design); } catch (error) { console.error(error); }      // without it the page is as it is for everyone
  prepareWhen(); startedAgain = takeStartWithout(); const cameBack = keptView();
  // The sizes in the settings are those of the tiles outside towns; the small ones are smaller by the square root of 7.
  settings.tileInnerRadiusMetres /= Math.sqrt(7); settings.tileOuterRadiusMetres /= Math.sqrt(7);
  element("panelHeader").onclick = () => { const collapsed = element("panel").classList.toggle("collapsed"); element("panelHeader").setAttribute("aria-expanded", String(!collapsed)); };
  element("compareButton").onclick = () => { compareWith(state.selection); const end = document.getElementById("compareEnd"); if (end) end.focus({ preventScroll: true }); };
  element("selectionValues").addEventListener("click", (event) => { const clock = event.target.closest(".clockButton");
    if (clock) { const { place } = clock.dataset; clockOpenAt = clockOpenAt === place ? "" : place; renderSelection(); const again = [...element("selectionValues").querySelectorAll(".clockButton")].find((one) => one.dataset.place === place); if (again) again.focus({ preventScroll: true }); return; }
    if (event.target.closest("#spentButton") && state.selection && isCalculated()) findSpent(state.selection.tile); if (event.target.closest("#withoutStop")) stopWithout(); if (event.target.closest("#withoutButton") && state.selection && isCalculated()) findWithout(state.selection.tile); });
  element("selectionClose").onclick = () => { state.selection = null; renderSelection(); };
  element("emptyHintButton").onclick = showAllTimes;
  element("moreButton").onclick = () => { showsMore = !showsMore; renderSelection(); };
  const cardFits = new ResizeObserver(fitCard); for (const one of ["legend", "selectionCard", "selectionValues"]) cardFits.observe(element(one)); addEventListener("resize", fitCard);
  element("markButton").onclick = toggleMark;
  element("townListButton").onclick = openTownList; element("townListCopy").onclick = copyTownList;
  element("textButton").onclick = () => { element("textBox").hidden = !element("textBox").hidden; textFor = ""; renderText(); }; element("textCopy").onclick = copyText;
  // With the keyboard (detail 0) the next step after adding a place is the next search.
  element("addPlaceButton").onclick = (event) => { addSelectionAsPlace(); if (design && narrowScreen.matches) { state.selection = null; renderSelection(); element("searchInput").value = ""; } if (!event.detail) element("searchInput").focus(); };      // on a phone the new design frees the map, as the ＋ beside a result does
  element("creditsButton").onclick = showSources; loadSourceOutlines().then(renderSources).catch(() => { /* the button to all sources stays */ }); addEventListener("resize", renderSources);
  setUpSearch();
  renderStatus();

  await showNight(); mapView = createMapView("map", {
    onSelect: (latitude, longitude, byRestingFinger, byFinger) => { if (design) design.mapTouched(true); if (tiles && !(byFinger && comesCloser(latitude, longitude))) selectTapped(...(byRestingFinger ? landUnderFinger(latitude, longitude) : [latitude, longitude])); },
    onPoint: (latitude, longitude, x, y) => { if (tiles) showTooltip(latitude, longitude, x, y); },
    onPointLeft: () => { hearLeft(); element("tooltip").hidden = true; markLegend(state.selection ? state.selection.tile : -1); mapView.revealMarkers(0, 0, -1, true); },
    onMoved: () => { if (regionMap) { regionMap.moved(); drawHexagons(false); renderSummits(); renderFilterValue(); renderStatus(); renderSources(); keepView(); } },
    onHeading: (view) => { if (regionMap) regionMap.headsFor(view); },
    onMoving: () => { if (regionMap) { regionMap.moving(); drawWhileMoving(); } },
    onBackground: (isAvailable) => { if (!isAvailable) { if (!design || element("finderNote").hidden && !(element("startNote").classList.contains("failure") && !element("startNote").hidden)) showFinderNote(NO_BACKGROUND, !design); } else if (finderNoteText === NO_BACKGROUND) showFinderNote(""); },
  });
  setNight(isNight);
  setUpWalk();
  if (design) setUpWords();
  element("mapWordsButton").onclick = () => { wordsAreWanted = true; wordsAbout = ""; renderWordsSoon(); element("mapWordsText").focus(); };
  // A finger that rests reads the times (slide.js). Zoomed in, the tile that is read is outlined, because the finger covers it.
  let readTimer = 0;
  followRestingFinger(element("map"), { isWanted: () => Boolean(tiles),
    onPoint: (x, y) => {
      const { lat, lng } = mapView.map.unproject([x, y]), tile = tiles.at(lat, lng); showTooltip(lat, lng, x, y, true);
      if (tile === fingerTile) return;
      fingerTile = tile; clearTimeout(readTimer); readTimer = setTimeout(() => { if (regionMap) regionMap.watch(watchedTiles()); }, 150);      // where the finger stays, not all it slides across
      if (mapView.map.getZoom() >= settings.tileLines.fromZoom) mapView.setSelection(tile < 0 ? null : tiles.outline(tile));   // farther out a tile is a dot, and every outline paints the map anew
    },
    onEnd: () => { hearLeft(); fingerTile = -1; clearTimeout(readTimer); if (regionMap) regionMap.watch(watchedTiles()); element("tooltip").hidden = true; mapView.revealMarkers(0, 0, -1, true); mapView.setSelection(state.selection ? tiles.outline(state.selection.tile) : null); } });
  if (!trials) renderTrials(); showHearing(); placePanelParts(); narrowScreen.addEventListener("change", () => { placePanelParts(); renderSelection(); });
  addEventListener("hashchange", () => { if (trials) { trials.linkChanged(); return; } const before = trial.choices; readTrials(); trialsChanged(before, true); if (searchIsReady && new URLSearchParams(location.hash.slice(1)).has("trials")) tellTrials(); });
  onTrickling((isTrickling) => { pageTrickles = isTrickling; renderStartNote(); });

  // The map opens where the places are, or on all countries, so that the first tiles loaded are those in view.
  mapView.map.setMinZoom(settings.leastZoom);
  const places = keptPlacePoints(true); if (!places.length && !linkInAddress()) designStands();
  if (startedAgain && startedAgain.view) mapView.map.jumpTo(startedAgain.view);
  else if (cameBack) mapView.map.jumpTo({ center: cameBack.center, zoom: cameBack.zoom });
  else if (places.length) mapView.map.fitBounds(opensCloser(places) ? boundsOf(places) : boundsAround(places), { padding: design ? design.padding(80) : 80, maxZoom: opensCloser(places) ? zoomOfOnePlace() : 9, duration: 0 }); else if (wantsExample()) showExampleView(); else showAllCountries();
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

  // A first visit on a slow line: the street map first, as it is what one finds the way with. The grey countries stand meanwhile, and a tap or a place is answered.
  const mayBegin = places.length || linkInAddress() || !isLineSlow() ? null : Promise.race([mapView.streetsIn(), new Promise((resolve) => setTimeout(resolve, settings.streetMapFirstMilliseconds))]);
  const made = await createRegionMap({
    mapView, mayBegin, isPhone: isPhoneDevice(), ticketNow: () => state.ticketMode, changesNow: () => state.changeTime, kindNow: () => state.kindOfDay,
    jobBefore: (job) => { const kindOfDay = settings.dayBefore[job.kindOfDay], other = { ...job, kindOfDay }; return kindOfDay ? { ...other, key: keyOf(other) } : null; },      // "Arrive by": the search for the day before
    getRegions: async (mark, folder) => { await described; const regions = regionsInUse = await openRegions(countryIndex, manifest, mark, folder); if (regions) countries = regions.countries; renderStartNote(); return regions; },
    onChange(what) {
      if (showsTownList && ["values", "done", "tiles"].includes(what)) townListSoon();
      if (!regionMap) return;
      if (what === "names") { namePlaces(); if (state.selection) { bringNameOf(state.selection.tile); nameSelection(); renderSelection(); } return; }
      if (what === "tiles") { drawSoon(); if (state.selection) { if (!state.selection.named) bringNameOf(state.selection.tile); nameSelection(); renderSelection(); } return; }
      if (what === "waits") { renderSelection(); return; }
      if (what === "trips") { renderTripLines(); renderBesideMap(); return; }
      if (what === "values" || what === "done") { showValuesSoon(); openUpSoon(); }
      if (what === "failed" || what === "search") { renderStartNote(); renderCalculations(); markLongRun(regionMap.searchesLeft() > settings.placesNamedPerTile || Boolean(regionMap.listProgress())); }
      if (what === "done") { renderWordsSoon(); triedAgain = false; goAhead(); if (state.places.length) setTimeout(forgetOutdatedFiles, 5000); renderSwitches(); setTimeout(renderStoredNote, 1500); namePlaces(); }
      renderStatus();
    },
  });
  // At most one painting in a tenth of a second while the first tiles come in.
  let drawTimer = 0;
  const drawSoon = () => { if (!drawTimer) drawTimer = setTimeout(() => { drawTimer = 0; drawHexagons(true, regionMap.isMoving()); if (shapes && drawn && drawn.count) { showShapes("drawn"); shapes = null; } if (state.selection) renderSelection(); }, Math.max(60, 2 * lastPaintMilliseconds)); };
  // The other direction in advance (trial ahead): its code comes when the trial is on. An example of a trial may be prepared, the one at the start is not.
  let ahead = null; const otherDirection = () => (trialChoice("ahead") !== "on" || isArriving() || example || isComparing() || placeAlone() ? [] : middleFirst([...targetOfPlaces({ direction: state.direction === "to" ? "from" : "to", kindOfDay: state.kindOfDay, ticketMode: state.ticketMode, changeTime: state.changeTime })]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })));
  goAhead = () => {
    if (trialChoice("ahead") !== "on") { made.stopPreparing(); return; } if (!hasCode("ahead", goAhead)) return;
    ahead ||= createAhead({ regionMap: made, isAdopting: (event) => event.target instanceof Element && Boolean(event.target.closest("#directionSwitch")), jobsOfOtherDirection: otherDirection }); ahead.viewIsComplete();
  };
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
    if (openLinkedList(linked)) { persist(); renderSwitches(); renderDayparts(); renderPlaces(); renderMarkers(); if (state.places.length && !startedAgain && !cameBack) showPlaces(80, 0); }
  }
  addressFollows = true; renderLists();
  const exampleStands = wantsExample() && !state.places.length ? showExample().then((isShown) => { if (!isShown && !cameBack && !guided && !state.places.length && !state.selection) showAllCountries(); }) : Promise.resolve();
  exampleStands.then(() => cameBack && cameBack.card && !state.selection ? selectPoint(...cameBack.card, false) : null).catch(() => { /* the card stays closed */ }).then(() => { viewIsKept = true; keepView(); });
  addEventListener("pagehide", keepView); document.addEventListener("visibilitychange", keepView);
  listsLoaded.then(() => renderLists());
  refreshValues();
  setUpPrinting({ mapView, title: () => legendTitleText, wordsToShare, places: () => state.places.map((place) => ({ name: sharedName(place), latitude: tiles.point(place.tile)[0] / 1e7, longitude: tiles.point(place.tile)[1] / 1e7 })), isComplete: () => regionMap.state.isDone && !refreshWaits, sources: sourcesText });
  globalThis.germanyTravelTimes = { state, settings, company: () => companyNow, regionMap, tiles, map: mapView.map, mapView, manifest: () => manifest, countries: () => countries, countryIndex: () => countryIndex,
    townRows: () => townList, placeRanges: () => placeRangesInForce().map(({ key, from, to }) => ({ key, from, to })), rangeNow: rangeInForce, restColour: () => SHOWN_COLOURS[ALL_COLOURS.length],
    aheadAt: clockShiftAt, isReady: () => searchIsReady, isComplete: () => regionMap.state.isDone && !refreshWaits, trialChoice, linkToShownList, valueOfTile: valueAt, wantedNow: () => middleFirst([...targetOfPlaces()]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })), countedPlaces: () => countedJobs.length, shares: () => Array.from(shares || []), drawn: () => drawn,
    tileAtPoint: (latitude, longitude) => tiles.at(latitude, longitude), lastPaintMilliseconds: () => lastPaintMilliseconds, apartNumber: NOT_YET_NUMBER,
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
// Told by the largest program file. In the browser's cache it says nothing, but then the rest may be there too.
function isLineSlow() {
  const [file] = performance.getEntriesByType("resource").filter((one) => /\/maplibre-gl\.js/.test(one.name) && one.transferSize > 100000);
  return Boolean(file) && file.transferSize / Math.max(1, file.responseEnd - file.startTime) * 1000 < settings.fastLineBytesPerSecond;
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
  if (isNarrow) mapView.map.panBy([0, mapView.map.project([settings.boundsOfAllCountries[0][0], settings.boundsOfAllCountries[0][1]]).y - (element("map").clientHeight - (design ? design.covered() : 125))], { duration: 0 });
}
const boundsOf = (points, east = 0, north = 0) => { const latitudes = points.map((point) => point[0]), longitudes = points.map((point) => point[1]); return [[Math.min(...longitudes) - east, Math.min(...latitudes) - north], [Math.max(...longitudes) + east, Math.max(...latitudes) + north]]; };
const boundsAround = (points) => boundsOf(points, 0.6, 0.4);
const placesBounds = () => (opensCloser(state.places) ? boundsOf : boundsAround)(state.places.map((place) => tiles.point(place.tile).map((degrees) => degrees / 1e7)));

start().catch((error) => {
  loadingText = ""; renderStatus(); element("statusLine").textContent = "The page could not start";
  console.error(error); showFailure(error);
});
