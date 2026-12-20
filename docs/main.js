// The page: places, switches, dayparts, search, and the wiring between the map, the calculations and the colours.
import { settings, KINDS_OF_DAY, DIRECTIONS, TICKET_MODES, COLOUR_SCALE_TRIALS, COLOUR_ORDER_TRIALS } from "./settings.js?v=7915cb8ec0";
import { loadManifest, removeOutdatedDataFiles } from "./data.js?v=7915cb8ec0";
import { loadTiles, tileAt, hexagonAt, outlineOf, cornersOf, hexagonsInBox, tileIdentifierText, tileOfIdentifierText } from "./tiles.js?v=7915cb8ec0";
import { hourShares, minutesOfTile, combineTiles, summariseLevel, colourOf, COLOUR_RANGES, setColourScale, minutesText, NO_CONNECTION_COLOUR } from "./combine.js?v=7915cb8ec0";
import { createCalculations } from "./calculations.js?v=7915cb8ec0";
import { createMapView, CREDITS } from "./mapview.js?v=7915cb8ec0";
import { search, loadStations } from "./search.js?v=7915cb8ec0";

const element = (identifier) => document.getElementById(identifier);
const DEFAULT_DAYPARTS = [
  { name: "Morning", hours: [6, 7, 8, 9], weight: 2 }, { name: "Day", hours: [10, 11, 12, 13, 14, 15], weight: 1 },
  { name: "Evening", hours: [16, 17, 18, 19], weight: 2 }, { name: "Night", hours: [20, 21, 22, 23, 0, 1, 2, 3, 4, 5], weight: 1 },
];
const state = { places: [], direction: "to", kindOfDay: "weekday", ticketMode: "all", colourScale: "gradient", colourOrder: "darkShort", dayparts: structuredClone(DEFAULT_DAYPARTS), activeDaypart: -1, selection: null };
let manifest = null, tiles = null, stations = null, calculations = null, mapView = null;
let tileValues = null, tilesWithoutConnection = 0, levelValues = new Map(), countedJobs = [], shares = null, drawn = null;
let loadingText = "Loading…", backgroundAvailable = true, finderNoteTimer = null;

// ---------------------------------------------------------------------------------------------------------------------
// What the visitor has set, kept in this browser only.

function persist() {
  try {
    localStorage.setItem(settings.storageKey, JSON.stringify({ places: state.places.map(({ identifierText, name, weight }) => ({ identifierText, name, weight })),
      direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode, colourScale: state.colourScale, colourOrder: state.colourOrder, dayparts: state.dayparts, activeDaypart: state.activeDaypart }));
  } catch (error) { /* storage is switched off: the page works, it only forgets */ }
}
function restore() {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(settings.storageKey) || "null"); } catch (error) { /* nothing kept */ }
  if (!kept) return;
  for (const place of Array.isArray(kept.places) ? kept.places : []) {
    const tile = tileOfIdentifierText(tiles, place.identifierText);
    if (tile >= 0) state.places.push({ identifierText: place.identifierText, tile, name: String(place.name || "Place").slice(0, 80), weight: Number(place.weight) >= 0 ? Number(place.weight) : 1 });
  }
  if (DIRECTIONS.some((direction) => direction.key === kept.direction)) state.direction = kept.direction;
  if (KINDS_OF_DAY.some((kind) => kind.key === kept.kindOfDay)) state.kindOfDay = kept.kindOfDay;
  if (TICKET_MODES.some((mode) => mode.key === kept.ticketMode)) state.ticketMode = kept.ticketMode;
  if (COLOUR_SCALE_TRIALS.some((trial) => trial.key === kept.colourScale)) state.colourScale = kept.colourScale;
  if (COLOUR_ORDER_TRIALS.some((trial) => trial.key === kept.colourOrder)) state.colourOrder = kept.colourOrder;
  setColourScale(state.colourScale, state.colourOrder);
  if (Array.isArray(kept.dayparts) && kept.dayparts.length) {
    const dayparts = kept.dayparts.map((daypart) => ({ name: String(daypart.name || "?").slice(0, 40), weight: Number(daypart.weight) >= 0 ? Number(daypart.weight) : 0,
      hours: [...new Set((Array.isArray(daypart.hours) ? daypart.hours : []).filter((hour) => Number.isInteger(hour) && hour >= 0 && hour < 24))] }));
    state.dayparts = dayparts;
    if (Number.isInteger(kept.activeDaypart) && kept.activeDaypart >= -1 && kept.activeDaypart < dayparts.length) state.activeDaypart = kept.activeDaypart;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Calculations wanted, values, colours

const kindLabel = (key) => KINDS_OF_DAY.find((kind) => kind.key === key).label;
const arrow = (direction) => (direction === "to" ? "→" : "←");
const ticketText = (ticketMode) => (ticketMode === "deutschlandticket" ? " · D\u2011Ticket only" : "")   // the hyphen that does not break the line;
const jobOfPlace = (place) => ({ identifierText: place.identifierText, tile: place.tile, name: place.name, weight: place.weight, direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode });
const wantedJobs = () => state.places.filter((place) => place.weight > 0).map(jobOfPlace);

function askForCalculations() { if (calculations) calculations.want(wantedJobs()); }

// Recomputes the value of every tile from the finished calculations. Cheap enough to run on every change of a weight.
function refreshValues() {
  shares = hourShares(state.dayparts, state.activeDaypart);
  countedJobs = [];
  if (calculations) for (const job of wantedJobs()) { const minutes = calculations.resultOf(job); if (minutes) countedJobs.push(Object.assign(job, { minutes })); }
  if (shares && countedJobs.length) { tileValues = combineTiles(countedJobs, shares, tiles.count); tilesWithoutConnection = 0; for (const value of tileValues) if (value !== value) tilesWithoutConnection++; }
  else tileValues = null;
  levelValues = new Map();
  drawHexagons(true); renderSelection();
}
let refreshScheduled = false;
function refreshValuesSoon() { if (!refreshScheduled) { refreshScheduled = true; requestAnimationFrame(() => { refreshScheduled = false; refreshValues(); }); } }

function valuesOfLevel(levelNumber) {
  if (!levelValues.has(levelNumber)) levelValues.set(levelNumber, summariseLevel(tiles.levels[levelNumber], tileValues, tiles.population));
  return levelValues.get(levelNumber);
}

function drawHexagons(evenIfUnmoved) {
  if (!mapView || !tiles) return;
  const visible = mapView.box(0), zoom = mapView.map.getZoom();
  if (!evenIfUnmoved && drawn && drawn.zoom === zoom && visible.west >= drawn.box.west && visible.east <= drawn.box.east && visible.south >= drawn.box.south && visible.north <= drawn.box.north) return;
  const box = mapView.box(0.2);
  if (!tileValues) { drawn = null; mapView.paintHexagons(box, new Map(), false); renderLegend(); return; }
  const chosen = hexagonsInBox(tiles, box.west, box.south, box.east, box.north), values = valuesOfLevel(chosen.levelNumber), groups = new Map();
  for (const index of chosen.indices) {
    const colour = colourOf(values[index]);
    let list = groups.get(colour);
    if (!list) groups.set(colour, (list = []));
    list.push(cornersOf(chosen.level, index));
  }
  drawn = { box, zoom, levelNumber: chosen.levelNumber, count: chosen.indices.length };
  mapView.paintHexagons(box, groups, chosen.levelNumber === 0 && zoom >= 11.5);
  renderLegend();
}

// ---------------------------------------------------------------------------------------------------------------------
// Legend, status, calculation list

const legendEnd = (minutes) => (minutes < 60 ? String(minutes) : minutes / 60 + " h");
function renderLegend() {
  const title = element("legendTitle"), scale = element("legendScale"), note = element("legendNote");
  const daypartText = state.activeDaypart < 0 ? "Overall" : state.dayparts[state.activeDaypart].name;
  title.textContent = (state.direction === "to" ? "To your places" : "From your places") + " · " + kindLabel(state.kindOfDay) + " · " + daypartText + ticketText(state.ticketMode);
  // The scale is fixed, so it is drawn once: one bar per range with its shades, the end values underneath.
  if (!scale.childElementCount) {
    for (const range of COLOUR_RANGES) {
      const part = document.createElement("div"); part.className = "legendRange"; part.dataset.range = range.name;
      const bar = document.createElement("div"); bar.className = "legendBar";
      for (const colour of range.colours) { const field = document.createElement("span"); field.style.background = colour; bar.append(field); }
      const ends = document.createElement("div"); ends.className = "legendEnds";
      // Gradient: the two ends. Steps: only the borders between the fields; the label above already names the ends.
      if (range.borders) { ends.style.justifyContent = "space-evenly"; ends.innerHTML = range.borders.map((border) => "<span>" + (border < 60 ? border : border / 60) + "</span>").join(""); }
      else ends.innerHTML = "<span>" + legendEnd(range.from) + "</span><span>" + legendEnd(range.upTo) + "</span>";
      const label = document.createElement("div"); label.className = "legendRangeLabel"; label.textContent = range.label;
      part.append(label, bar, ends); scale.append(part);
    }
  }
  const wanted = wantedJobs().length;
  if (!tileValues) {
    note.textContent = !state.places.length ? "Choose a place to colour the map." : !wanted ? "Every place has weight 0." : !shares ? "No hour counts: give a daypart hours and a weight." : "Calculating…";
    return;
  }
  const parts = ["Weighted mean travel time, door to door, waiting included. A colour means the same minutes everywhere."];
  if (countedJobs.length < wanted) parts.push("So far " + countedJobs.length + " of " + wanted + " places are in.");
  if (tilesWithoutConnection) parts.push("<span class=\"swatch\" style=\"background:" + NO_CONNECTION_COLOUR + "\"></span> no connection within 24 hours.");
  if (drawn && drawn.levelNumber > 0) parts.push("Zoomed out: each hexagon is the average of the tiles inside it, weighted by residents; a tile without a connection counts as 24 hours.");
  note.innerHTML = parts.join(" ");
}

function renderStatus() {
  const line = element("statusLine"), fill = element("progressFill"), bar = element("progressBar");
  const calculationState = calculations ? calculations.state : null;
  let text = loadingText, fraction = null, busy = Boolean(loadingText);
  if (!loadingText && calculationState) {
    const wanted = wantedJobs().length, running = calculationState.running;
    if (calculationState.failure) text = "Stopped: " + calculationState.failure;
    else if (running) {
      const number = wanted - calculationState.waiting;
      text = "Calculating " + number + " of " + wanted + ": " + arrow(running.direction) + " " + running.name + (running.step === "tiles" ? " · tiles " + Math.round(running.fraction * 100) + "%" : " · searching the timetable");
      fraction = (number - 1 + (running.step === "tiles" ? 0.7 + 0.3 * running.fraction : 0.35)) / wanted; busy = true;
    } else if (calculationState.loadingText) { text = calculationState.loadingText + " (" + kindLabel(state.kindOfDay) + ticketText(state.ticketMode) + ")…"; busy = true; }
    else if (!state.places.length) text = "Search or tap the map to choose a place";
    else text = (wanted < state.places.length ? wanted + " of " + state.places.length + " places count (the others have weight 0) · " : state.places.length + (state.places.length === 1 ? " place · " : " places · ")) + (state.direction === "to" ? "to" : "from") + " · " + kindLabel(state.kindOfDay) + ticketText(state.ticketMode);
  }
  line.textContent = text;
  bar.classList.toggle("busy", busy); bar.classList.toggle("unknown", busy && fraction === null);
  fill.style.width = fraction === null ? "" : Math.round(fraction * 100) + "%";
  document.body.dataset.busy = busy ? "yes" : "no";
}

function renderCalculations() {
  const calculationState = calculations.state, now = element("calculationNow"), list = element("calculationList"), failure = element("failureNote");
  failure.hidden = !calculationState.failure; failure.textContent = calculationState.failure ? calculationState.failure + " Changing a place or a switch tries again." : "";
  const running = calculationState.running;
  now.textContent = running ? "Running: " + arrow(running.direction) + " " + running.name + ", " + kindLabel(running.kindOfDay) + ticketText(running.ticketMode) + " · " + calculationState.waiting + " waiting"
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
  element("engineNote").textContent = calculationState.engine ? "Timetable in memory: " + kindLabel(calculationState.engine.kindOfDay) + ticketText(calculationState.engine.ticketMode) + ", " + calculationState.engine.memoryMegabytes + " MB. It is released when another kind of day or the other ticket setting is needed, or after a pause."
    : calculationState.finished.length ? "The timetable has been released from memory; the results stay." : "";
}

// ---------------------------------------------------------------------------------------------------------------------
// Places

function renderPlaces() {
  const list = element("placesList"); list.textContent = "";
  state.places.forEach((place, index) => {
    const row = document.createElement("div"); row.className = "placeRow";
    const badge = document.createElement("span"); badge.className = "placeBadge"; badge.textContent = String(index + 1);
    const name = document.createElement("input"); name.type = "text"; name.value = place.name; name.title = "Name"; name.setAttribute("aria-label", "Name of place " + (index + 1));
    name.oninput = () => { place.name = name.value.slice(0, 80) || "Place"; persist(); renderMarkers(); };
    name.onchange = () => { renderSelection(); };
    const weight = document.createElement("input"); weight.type = "number"; weight.min = "0"; weight.step = "0.5"; weight.value = String(place.weight); weight.title = "Weight"; weight.setAttribute("aria-label", "Weight of place " + (index + 1));
    weight.oninput = () => { place.weight = Math.max(0, Number(weight.value) || 0); persist(); askForCalculations(); refreshValuesSoon(); };
    const show = document.createElement("button"); show.type = "button"; show.textContent = "⌖"; show.title = "Show on the map"; show.setAttribute("aria-label", "Show place " + (index + 1) + " on the map");
    show.onclick = () => mapView.showPoint(tiles.latitudeE7[place.tile] / 1e7, tiles.longitudeE7[place.tile] / 1e7);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "✕"; remove.title = "Remove"; remove.setAttribute("aria-label", "Remove place " + (index + 1));
    remove.onclick = () => { state.places.splice(index, 1); placesChanged(); };
    row.append(badge, name, weight, show, remove); list.append(row);
  });
  element("placesHint").textContent = state.places.length ? "Weights say how much each place counts, for example trips per week. Places stay in this browser only."
    : "Search above or tap the map to pick a tile, then add it as a place. The map then shows for every tile of Germany the travel time to your places, or from them.";
}
function renderMarkers() {
  mapView.setPlaceMarkers(state.places.map((place, index) => ({ latitude: tiles.latitudeE7[place.tile] / 1e7, longitude: tiles.longitudeE7[place.tile] / 1e7, label: String(index + 1), title: place.name })));
}
function placesChanged() { persist(); renderPlaces(); renderMarkers(); askForCalculations(); refreshValues(); }

// ---------------------------------------------------------------------------------------------------------------------
// Selecting a tile

function nameOfTile(tile) {
  const first = tiles.accessOffsets[tile];
  if (stations && tiles.accessOffsets[tile + 1] > first) return "Near " + stations.nameOf(tiles.accessStations[first]);
  return (tiles.latitudeE7[tile] / 1e7).toFixed(4) + "° N, " + (tiles.longitudeE7[tile] / 1e7).toFixed(4) + "° E";
}
function selectPoint(latitude, longitude, name, moveMap) {
  const tile = tileAt(tiles, latitude, longitude);
  if (tile < 0) { showFinderNote("That point is outside Germany. Every tile of Germany can be a place."); return false; }
  state.selection = { tile, name: name || nameOfTile(tile), named: Boolean(name) };
  if (moveMap) mapView.showPoint(tiles.latitudeE7[tile] / 1e7, tiles.longitudeE7[tile] / 1e7);
  renderSelection();
  return true;
}
function valueLines(tile) {
  const lines = [];
  if (tileValues) {
    const value = tileValues[tile];
    lines.push("<b>" + minutesText(value) + "</b>" + (value === value ? "" : " within 24 hours"));
    for (const job of countedJobs) lines.push(arrow(job.direction) + " " + escapeText(job.name) + ": " + minutesText(minutesOfTile(job.minutes, tile, shares)) + (countedJobs.length > 1 ? " · weight " + job.weight : ""));
  }
  return lines;
}
const escapeText = (text) => text.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[character]));
function renderSelection() {
  const card = element("selectionCard"), selection = state.selection;
  card.hidden = !selection;
  if (!mapView) return;
  if (!selection) { mapView.setSelection(null); return; }
  mapView.setSelection(outlineOf(tiles.levels[0], selection.tile));
  const placeNumber = state.places.findIndex((place) => place.tile === selection.tile);
  element("selectionName").textContent = placeNumber >= 0 ? state.places[placeNumber].name : selection.name;
  const lines = valueLines(selection.tile);
  lines.push(tiles.population[selection.tile].toLocaleString("en") + " residents in this tile");
  element("selectionValues").innerHTML = lines.join("<br>");
  const button = element("addPlaceButton");
  button.disabled = placeNumber >= 0; button.textContent = placeNumber >= 0 ? "Place " + (placeNumber + 1) + " of your list" : "＋ Add as place";
}
function addSelectionAsPlace() {
  const selection = state.selection;
  if (!selection || state.places.some((place) => place.tile === selection.tile)) return;
  state.places.push({ identifierText: tileIdentifierText(tiles, selection.tile), tile: selection.tile, name: selection.name.replace(/^Near /, ""), weight: 1 });
  placesChanged();
}

function showTooltip(latitude, longitude, x, y) {
  const tooltip = element("tooltip");
  if (!tileValues || !drawn) { tooltip.hidden = true; return; }
  const level = tiles.levels[drawn.levelNumber], index = hexagonAt(level, latitude, longitude);
  if (index < 0) { tooltip.hidden = true; return; }
  let lines;
  if (drawn.levelNumber === 0) lines = ["<span class=\"quietText\">" + escapeText(nameOfTile(index)) + "</span>", ...valueLines(index)];
  else {
    const value = valuesOfLevel(drawn.levelNumber)[index], tileCount = level.firstTile[index + 1] - level.firstTile[index];
    lines = ["<b>" + minutesText(value) + "</b>" + (value === value ? betterThanText(value) : ""),
      "<span class=\"quietText\">average of " + tileCount + " tiles, " + Math.round(level.population[index]).toLocaleString("en") + " residents · zoom in for single tiles</span>"];
  }
  tooltip.innerHTML = lines.join("<br>"); tooltip.hidden = false;
  const mapBox = element("map").getBoundingClientRect();
  tooltip.style.left = Math.min(mapBox.left + x + 14, window.innerWidth - tooltip.offsetWidth - 8) + "px";
  tooltip.style.top = Math.min(mapBox.top + y + 14, window.innerHeight - tooltip.offsetHeight - 8) + "px";
}

// ---------------------------------------------------------------------------------------------------------------------
// Search and "my location"

function showFinderNote(text, stay) {
  const note = element("finderNote");
  note.textContent = text; note.hidden = !text;
  clearTimeout(finderNoteTimer);
  if (text && !stay) finderNoteTimer = setTimeout(() => { note.hidden = true; }, 6000);
}
function setUpSearch() {
  const input = element("searchInput"), box = element("searchResults");
  let typingTimer = null, pickFirst = false;
  const hide = () => { box.hidden = true; box.textContent = ""; };
  const pick = (result) => { hide(); showFinderNote(""); input.blur(); selectPoint(result.latitude, result.longitude, result.label, true); };
  async function run() {
    const question = input.value.trim();
    if (question.length < 3) { hide(); return; }
    const answer = await search(question, mapView.centre(), manifest, (latitude, longitude) => tileAt(tiles, latitude, longitude) >= 0);
    if (!answer || input.value.trim() !== question) return;
    box.textContent = ""; box.dataset.source = answer.source; box.dataset.question = question;
    for (const result of answer.results) {
      const button = document.createElement("button"); button.type = "button"; button.className = "searchResult";
      const label = document.createElement("span"); label.textContent = result.label;
      const detail = document.createElement("small"); detail.textContent = result.detail;
      button.append(label, detail); button.onclick = () => pick(result);
      box.append(button);
    }
    box.hidden = !answer.results.length;
    showFinderNote(answer.source === "stations" ? (answer.results.length ? "The address search is not answering. These are stops from the timetable." : "The address search is not answering, and no stop has this name.")
      : answer.results.length ? "" : "Nothing found in Germany.", true);
    if (pickFirst && answer.results.length) pick(answer.results[0]);
    pickFirst = false;
  }
  input.addEventListener("input", () => { clearTimeout(typingTimer); pickFirst = false; typingTimer = setTimeout(run, settings.searchTypingPauseMilliseconds); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { clearTimeout(typingTimer); pickFirst = true; run(); }
    if (event.key === "Escape") { hide(); input.blur(); }
  });
  element("locateButton").onclick = () => {
    if (!navigator.geolocation) { showFinderNote("This browser does not give its location."); return; }
    showFinderNote("Asking the device for its location…", true);
    navigator.geolocation.getCurrentPosition(
      (position) => { showFinderNote(""); selectPoint(position.coords.latitude, position.coords.longitude, "My location", true); },
      () => showFinderNote("The location is not available. Search or tap the map instead."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Switches and dayparts

function renderSwitch(container, options, current, choose) {
  container.textContent = "";
  for (const option of options) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = option.label; button.dataset.value = option.key;
    button.className = option.key === current ? "on" : ""; button.onclick = () => choose(option.key);
    container.append(button);
  }
}
function renderSwitches() {
  renderSwitch(element("directionSwitch"), DIRECTIONS, state.direction, (key) => { state.direction = key; switchesChanged(); });
  renderSwitch(element("kindOfDaySwitch"), KINDS_OF_DAY, state.kindOfDay, (key) => { state.kindOfDay = key; switchesChanged(); });
  renderSwitch(element("ticketSwitch"), TICKET_MODES, state.ticketMode, (key) => { state.ticketMode = key; switchesChanged(); });
  renderSwitch(element("shortRangeSwitch"), COLOUR_SCALE_TRIALS, state.colourScale, (key) => { state.colourScale = key; setColourScale(key, state.colourOrder); element("legendScale").replaceChildren(); switchesChanged(); });
  renderSwitch(element("colourOrderSwitch"), COLOUR_ORDER_TRIALS, state.colourOrder, (key) => { state.colourOrder = key; setColourScale(state.colourScale, key); element("legendScale").replaceChildren(); switchesChanged(); });
}
function switchesChanged() { persist(); renderSwitches(); askForCalculations(); refreshValues(); }

function renderDayparts() {
  const bar = element("daypartBar"); bar.textContent = "";
  const chip = (label, index) => {
    const button = document.createElement("button"); button.type = "button"; button.className = "chip" + (index === state.activeDaypart ? " on" : ""); button.textContent = label;
    button.onclick = () => { state.activeDaypart = index; persist(); renderDayparts(); refreshValues(); };
    bar.append(button);
  };
  chip("Overall", -1);
  state.dayparts.forEach((daypart, index) => chip(daypart.name, index));
  const add = document.createElement("button"); add.type = "button"; add.className = "chip"; add.textContent = "＋ new";
  add.onclick = () => { state.dayparts.push({ name: "Custom " + (state.dayparts.length + 1), hours: [9, 10, 11, 12, 13, 14, 15, 16], weight: 1 }); state.activeDaypart = state.dayparts.length - 1; persist(); renderDayparts(); refreshValues(); };
  bar.append(add);

  const editor = element("daypartEditor"), hint = element("overallHint");
  editor.hidden = state.activeDaypart < 0; hint.hidden = state.activeDaypart >= 0;
  if (state.activeDaypart < 0) return;
  const daypart = state.dayparts[state.activeDaypart], name = element("daypartName"), weight = element("daypartWeight"), grid = element("hourGrid");
  name.value = daypart.name; weight.value = String(daypart.weight);
  name.oninput = () => { daypart.name = name.value.slice(0, 40) || "?"; persist(); bar.querySelector(".chip.on").textContent = daypart.name; renderLegend(); };
  weight.oninput = () => { daypart.weight = Math.max(0, Number(weight.value) || 0); persist(); refreshValuesSoon(); };
  grid.textContent = "";
  for (let hour = 0; hour < 24; hour++) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = String(hour).padStart(2, "0");
    button.className = daypart.hours.includes(hour) ? "on" : ""; button.title = hour + ":00 to " + (hour + 1) + ":00";
    button.onclick = () => {
      const position = daypart.hours.indexOf(hour);
      if (position >= 0) daypart.hours.splice(position, 1); else daypart.hours.push(hour);
      button.className = daypart.hours.includes(hour) ? "on" : ""; persist(); refreshValuesSoon();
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
function renderAbout() {
  const days = KINDS_OF_DAY.map((kind) => { const day = manifest.days[kind.key]; return "<b>" + kind.label + "</b>: " + dateText(day.date) + (day.fill_date ? " (routes without any trip that day are filled in from " + dateText(day.fill_date) + ")" : ""); });
  element("aboutText").innerHTML = "Travel times by public transport and on foot, door to door, between your places and every tile of Germany (" + manifest.tiles.count.toLocaleString("en") + " hexagons of about 0.7 km²). " +
    "Each value is the average over the departures within an hour, waiting included; walking is at " + manifest.walking.kilometres_per_hour + " km/h on real paths.<br><br>" +
    "<b>Timetable days used</b> (feed " + escapeText(manifest.feed.version) + "):<br>" + days.join("<br>") + "<br><b>School holidays are not covered</b> by any kind of day. Delays, disruptions and on-demand booking rules are not either.<br><br>" +
    "<b>D-Ticket only</b> leaves out every trip the Deutschlandticket does not cover: long-distance trains (such as ICE, IC, EC, RJ, night trains, TGV, FlixTrain) and long-distance coaches (" +
    manifest.days.weekday.trips_not_covered_by_deutschlandticket.toLocaleString("en") + " of " + manifest.days.weekday.trips.toLocaleString("en") + " trips on Mon–Thu). The feed has no fares, so trips are sorted by operator and train category; single exceptions are possible, " +
    "for example a tourist railway, a ferry or a stretch abroad that the ticket does not cover.<br><br>" +
    "Everything is calculated on this device. Your places are kept in this browser only and are never sent anywhere. The address search sends what you type to the search service; the background map is loaded from the map service.";
  element("creditsText").innerHTML = "<b>Credits.</b> " + CREDITS + " · Background map: OpenFreeMap © OpenMapTiles, data from OpenStreetMap · Libraries: MapLibre GL JS (BSD 3-Clause), h3-js (Apache 2.0).";
}

function showStartNote(text, isFailure) {
  const note = element("startNote");
  note.textContent = text; note.hidden = !text; note.classList.toggle("failure", Boolean(isFailure));
}

// ---------------------------------------------------------------------------------------------------------------------
// Start

async function start() {
  element("panelHeader").onclick = () => { const collapsed = element("panel").classList.toggle("collapsed"); element("panelHeader").setAttribute("aria-expanded", String(!collapsed)); };
  element("selectionClose").onclick = () => { state.selection = null; renderSelection(); };
  element("addPlaceButton").onclick = addSelectionAsPlace;
  renderStatus();

  mapView = createMapView("map", {
    onSelect: (latitude, longitude) => { if (tiles) selectPoint(latitude, longitude, "", false); },
    onPoint: (latitude, longitude, x, y) => { if (tiles) showTooltip(latitude, longitude, x, y); },
    onPointLeft: () => { element("tooltip").hidden = true; },
    onMoved: () => drawHexagons(false),
    onBackground: (isAvailable) => { backgroundAvailable = isAvailable; if (!isAvailable) showFinderNote("The background map is not answering. Everything else works; search for a place to find your way.", true); },
  });

  manifest = await loadManifest();
  // The walking tables hold station numbers; they are only right together with the stations file they were built for.
  if (manifest.tiles.stations_identifier !== manifest.stations.identifier || manifest.footpaths.stations_identifier !== manifest.stations.identifier)
    throw new Error("The data files of this site do not belong together (stations and walking tables). Nothing was calculated.");
  renderAbout();
  loadingText = "Loading the tiles of Germany…"; renderStatus();
  tiles = await loadTiles(manifest, (fraction) => { loadingText = "Loading the tiles of Germany… " + Math.round(fraction * 100) + "%"; renderStatus(); });
  restore();
  calculations = createCalculations(manifest, tiles, () => { renderStatus(); renderCalculations(); showStartNote(calculations.state.failure ? "The calculation stopped: " + calculations.state.failure : "", true); const finishedCount = calculations.state.finished.length; if (finishedCount !== start.finishedSeen) { start.finishedSeen = finishedCount; refreshValues(); } });
  loadingText = ""; showStartNote("");
  setUpSearch(); renderSwitches(); renderDayparts(); renderPlaces(); renderMarkers(); renderCalculations(); renderStatus();
  askForCalculations(); refreshValues();
  if (state.places.length) mapView.map.fitBounds(placesBounds(), { padding: 80, maxZoom: 9, duration: 0 });
  globalThis.germanyTravelTimes = { state, tiles, manifest, calculations, colourOf, tileAt: (latitude, longitude) => tileAt(tiles, latitude, longitude),
    valueOfTile: (tile) => (tileValues ? tileValues[tile] : null), hourlyMinutes: (placeNumber, tile) => { const job = countedJobs[placeNumber]; return job ? Array.from(job.minutes.subarray(tile * 24, tile * 24 + 24)) : null; },
    drawn: () => drawn, map: mapView.map,
    // share of the hexagon picture that is painted (for the checks)
    paintedShare: () => { const canvas = mapView.hexagonCanvas, pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; let painted = 0, looked = 0; for (let at = 3; at < pixels.length; at += 4 * 97) { looked++; if (pixels[at] > 0) painted++; } return painted / looked; }, backgroundAvailable: () => backgroundAvailable };
  removeOutdatedDataFiles(manifest);
  loadStations(manifest).then((loaded) => { stations = loaded; if (state.selection && !state.selection.named) { state.selection.name = nameOfTile(state.selection.tile); renderSelection(); } }).catch(() => { /* names are a convenience */ });
}
function placesBounds() {
  let west = 180, east = -180, south = 90, north = -90;
  for (const place of state.places) { const latitude = tiles.latitudeE7[place.tile] / 1e7, longitude = tiles.longitudeE7[place.tile] / 1e7; west = Math.min(west, longitude); east = Math.max(east, longitude); south = Math.min(south, latitude); north = Math.max(north, latitude); }
  return [[west - 0.6, south - 0.4], [east + 0.6, north + 0.4]];
}

start().catch((error) => {
  loadingText = ""; element("statusLine").textContent = "The page could not start";
  showStartNote("The page could not start: " + String((error && error.message) || error) + " Reload to try again.", true);
});
