"""Trial "round trip": python3 -I round_trip.py <folder with main.js>. Fits docs/page of 29edef6, alone or with the other trials (before blink.py).
With three or more places a button works out in which order they are visited with the least time on the way, as a telescope is planned to lose the least time between its stars. It only uses times the page works out anyway."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "round", label: "Round trip", options: [{ key: "off", label: "Off" }, { key: "on", label: "Button under the places" }], default: "off", look: "Choose three or more places and press “Quickest round trip” below them." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("here ? here.tile : -1]);", "here ? here.tile : -1, ...tilesOfRoundTrip()]);\n  renderRoundTrip();"),
  ("  element(\"weightsHint\").hidden = !state.places.length;\n", "  element(\"weightsHint\").hidden = !state.places.length;\n  renderRoundTrip();\n"),
  ("// Lists of places: prestored ones from lists.json,", r'''// Trial "round trip": the order of the places with the least time on the way.
const ROUND_MOST = 16;                                                    // so many can be ordered exactly in a moment
let round = null;                                                          // { goesBack, hours, mark, order, total, entered } while the button is pressed
const roundJobs = () => wantedJobs();
const canRound = () => trialChoice("round") === "on" && Boolean(regionMap) && roundJobs().length >= 3 && roundJobs().length <= ROUND_MOST;
const tilesOfRoundTrip = () => (round && canRound() ? roundJobs().map((job) => job.tile) : []);
// Minutes from every place to every other one: the average of the hours that count, like the numbers on the map; null while one is missing.
function minutesBetween(jobs) {
  const from = jobs.map(() => new Float64Array(jobs.length));
  let known = 0;
  jobs.forEach((job, one) => jobs.forEach((place, other) => {
    if (one === other) { known++; return; }
    const pair = keyOf(job) + "|" + place.tile, found = round.hours.get(pair) || regionMap.hoursAt(keyOf(job), place.tile); if (!found) return;
    if (!round.hours.has(pair)) round.hours.set(pair, Uint16Array.from(found));          // what has been found stays while the button is pressed
    const hours = round.hours.get(pair);
    let sum = 0; for (let hour = 0; hour < 24; hour++) if (shares[hour] > 0) sum += shares[hour] * hours[hour];
    if (job.direction === "to") from[other][one] = sum; else from[one][other] = sum; known++;
  }));
  return { from, share: known / (jobs.length * jobs.length) };
}
const lengthOf = (order, from, goesBack) => order.reduce((sum, place, at) => sum + (at + 1 < order.length ? from[place][order[at + 1]] : goesBack ? from[place][order[0]] : 0), 0);
// The best order beginning with the first place, found exactly: for every set of visited places and every last one of them only the quickest way is kept.
function bestOrder(from, goesBack) {
  const count = from.length;
  const others = count - 1, sets = 1 << others, best = new Float64Array(sets * others).fill(Infinity), before = new Int8Array(sets * others).fill(-1);
  for (let place = 0; place < others; place++) best[(1 << place) * others + place] = from[0][place + 1];
  for (let set = 1; set < sets; set++) for (let last = 0; last < others; last++) {
    const sofar = best[set * others + last]; if (!(sofar < Infinity)) continue;
    for (let next = 0; next < others; next++) { if (set & (1 << next)) continue; const at = (set | (1 << next)) * others + next, time = sofar + from[last + 1][next + 1]; if (time < best[at]) { best[at] = time; before[at] = last; } }
  }
  let set = sets - 1, last = 0;
  for (let place = 0, least = Infinity; place < others; place++) { const time = best[set * others + place] + (goesBack ? from[place + 1][0] : 0); if (time < least) { least = time; last = place; } }
  const order = [];
  while (last >= 0) { order.unshift(last + 1); const earlier = before[set * others + last]; set &= ~(1 << last); last = earlier; }
  return [0, ...order];
}
function drawRoundTrip(order, jobs) {
  const { map } = mapView, points = order.map((place) => tiles.point(jobs[place].tile)).map(([latitude, longitude]) => [longitude / 1e7, latitude / 1e7]);
  const data = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: points } };
  if (!map.isStyleLoaded() && !map.getSource("round-trip")) return;
  if (map.getSource("round-trip")) { map.getSource("round-trip").setData(data); return; }
  if (!points.length) return;
  map.addSource("round-trip", { type: "geojson", data });
  map.addLayer({ id: "round-trip-edge", type: "line", source: "round-trip", layout: { "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 5 } });
  map.addLayer({ id: "round-trip", type: "line", source: "round-trip", layout: { "line-join": "round" }, paint: { "line-color": settings.markerColour, "line-width": 2, "line-dasharray": [3, 2] } });
}
function renderRoundTrip() {
  let box = document.getElementById("roundTrip");
  if (!box) { if (trialChoice("round") !== "on") return; box = document.createElement("div"); box.id = "roundTrip"; element("placesHint").after(box); }
  box.hidden = !canRound();
  if (box.hidden) { if (round) { round = null; drawRoundTrip([], []); } return; }
  const write = (html) => { if (box.dataset.html === html) return false; box.dataset.html = html; box.innerHTML = html; return true; };
  if (!round) { if (write("<button type=\"button\" class=\"quiet\">Quickest round trip</button>")) box.firstChild.onclick = () => { round = { goesBack: true, hours: new Map() }; showValues(); }; return; }
  const jobs = roundJobs(), end = () => { round = null; drawRoundTrip([], []); showValues(); };
  const { from, share } = shares ? minutesBetween(jobs) : { from: null, share: 0 };
  if (share < 1) {
    drawRoundTrip([], []);
    if (write("<b>Quickest round trip</b><div>" + (shares ? "Calculating the trips between your places… " + Math.floor(100 * share) + "%" : "No hour counts.") + "</div><button type=\"button\" class=\"quiet\">Close</button>")) box.lastChild.onclick = end;
    return;
  }
  const mark = JSON.stringify([round.goesBack, jobs.map((job) => [job.name, job.tile]), from.map((row) => [...row])]);
  if (round.mark !== mark) {
    round.mark = mark; round.isApart = from.some((row) => row.some((time) => time >= settings.noConnectionMinutes));
    round.order = bestOrder(from, round.goesBack); round.total = lengthOf(round.order, from, round.goesBack); round.entered = lengthOf([...from.keys()], from, round.goesBack);
  }
  const stops = round.goesBack ? [...round.order, round.order[0]] : round.order, isInOrder = round.order.every((place, at) => place === at), saved = Math.round(round.entered) - Math.round(round.total);
  const isNew = write("<b>" + (round.goesBack ? "Quickest round trip" : "Quickest order, one way") + ": " + minutesText(round.total) + " on the way</b>"
    + "<ol>" + stops.map((place, at) => "<li><span class=\"roundLeg\">" + (at ? "↓ " + minutesText(from[stops[at - 1]][place]) : "") + "</span><span>" + escapeText(jobs[place].name) + "</span></li>").join("") + "</ol>"
    + "<div class=\"note\">" + (isInOrder ? "Your places already stand in this order. " : saved > 0 ? minutesText(saved) + " less than in the order of your list. " : "") + "Averages with walking and waiting; stays not counted."
    + (round.isApart ? " Between some places there is no connection within 24 h at some hours; these count as 24 h." : "") + "</div>"
    + "<label><input type=\"checkbox\"" + (round.goesBack ? " checked" : "") + "> Back to " + escapeText(jobs[0].name) + "</label>"
    + "<div class=\"roundButtons\">" + (isInOrder ? "" : "<button type=\"button\" class=\"quiet\" data-does=\"sort\">Number the places this way</button> ") + "<button type=\"button\" class=\"quiet\" data-does=\"end\">Close</button></div>");
  drawRoundTrip(stops, jobs);
  if (!isNew) return;
  box.querySelector("input").onchange = (event) => { round.goesBack = event.target.checked; renderRoundTrip(); };
  box.querySelector("[data-does=end]").onclick = end;
  const sort = box.querySelector("[data-does=sort]");
  if (sort) sort.onclick = () => { const counted = state.places.filter((place) => place.weight > 0), others = state.places.filter((place) => !(place.weight > 0)); state.places = [...round.order.map((place) => counted[place]), ...others]; placesChanged(); };
}

// Lists of places: prestored ones from lists.json,'''),
 ]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as style: style.write('''/* Trial "round trip". */
#roundTrip { margin-top: 8px; font-size: 13px; line-height: 1.45; } #roundTrip ol { list-style: none; margin: 6px 0; padding: 0; }
#roundTrip li { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 6px; padding: 2px 0; } #roundTrip li span:last-child { font-weight: 600; overflow-wrap: anywhere; }
.roundLeg { color: var(--ink2); white-space: nowrap; } #roundTrip label { display: flex; align-items: center; gap: 6px; min-height: 32px; } .roundButtons { display: flex; flex-wrap: wrap; gap: 6px; }
''')
