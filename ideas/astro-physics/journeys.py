"""Trial "see the connections": python3 -I journeys.py <folder with main.js>. Fits docs/page of 29edef6, alone or with the other trials (before blink.py, before or after hours_chart.py).
A link in the card of a tile that opens a journey planner with start, destination and, where the planner takes it, the day and hour filled in. Nothing is sent before somebody taps it."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "journeys", label: "See the connections", options: [{ key: "off", label: "Off" }, { key: "transitous", label: "Transitous" }, { key: "google", label: "Google Maps" }], default: "off", look: "Tap the map: a link in the card opens the actual trains and buses for this trip." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("  if (tiles.residents(selection.tile)) lines.push(", "  if (placeNumber < 0 && journeysOf(selection.tile)) lines.push(journeysOf(selection.tile));\n  if (tiles.residents(selection.tile)) lines.push("),
  ("// The tile's time in each part of the day, once every place is in.\n", r'''// The name a visitor gave a place is not passed on.
// Trial "see the connections": links to a journey planner, one per place. The addresses are made here; the planner learns of the trip only when a link is opened.
// Long walks are allowed as on the map; without that Transitous misses far-off spots.
const PLANNERS = {
  transitous: { site: "transitous.org", address: (from, to, when) => "https://api.transitous.org/?" + new URLSearchParams({ fromPlace: from.at, fromName: from.name, toPlace: to.at, toName: to.name, time: when.toISOString(), maxPreTransitTime: 3600, maxPostTransitTime: 3600 }) },
  google: { site: "Google Maps", address: (from, to) => "https://www.google.com/maps/dir/?" + new URLSearchParams({ api: 1, origin: from.at, destination: to.at, travelmode: "transit" }) },
};
// The day whose buses the map shows (its trains can come from another one, but on that day many school buses may be missing), 9 o'clock; once it is over, the next such day.
function dayForPlanner() {
  const dayOfWeek = { weekday: 3, friday: 5, saturday: 6, sunday: 0 }[state.kindOfDay], day = manifest.days[state.kindOfDay].date, when = new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100, 9);
  if (when > Date.now()) return when;
  const next = new Date(); next.setHours(9, 0, 0, 0); do next.setDate(next.getDate() + 1); while (next.getDay() !== dayOfWeek);
  return next;
}
function journeysOf(tile) {
  const planner = PLANNERS[trialChoice("journeys")], value = valueAt(tile), counted = jobsAt(tile);
  if (!planner || !(value > 0) || isComparing() || !counted.length || counted.length > settings.placesNamedPerTile || counted.length < wantedJobs().length) return "";
  const spot = (at, name) => { const [latitude, longitude] = tiles.point(at); return { at: (latitude / 1e7).toFixed(5) + "," + (longitude / 1e7).toFixed(5), name }; };
  const here = spot(tile, element("selectionName").textContent.replace(/^Near /, "")), when = dayForPlanner();
  const links = counted.map((job) => { const there = spot(job.tile, job.direction === "to" ? "Destination" : "Start"), [from, to] = job.direction === "to" ? [here, there] : [there, here];
    return "<a href=\"" + escapeText(planner.address(from, to, when)) + "\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"" + escapeText("See the connections " + (job.direction === "to" ? "to " : "from ") + job.name + " on " + planner.site) + "\">" + (counted.length > 1 ? escapeText(job.name) : "See the connections") + "</a>"; });
  return "<span class=\"journeys\">" + (counted.length > 1 ? "See the connections: " + links.join(" · ") : links[0]) + " <span class=\"quietText\">(opens " + planner.site + " and tells it both spots)</span></span>";
}
// The tile's time in each part of the day, once every place is in.
''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as style: style.write('/* Trial "see the connections": room for a finger. */\n.journeys a { padding: 6px 0; font-weight: 600; }\n')
