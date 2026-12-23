"""Trial "best hour to leave": python3 -I hours_chart.py <folder with main.js>. Fits docs/page of 29edef6, alone or before blink.py.
A chart of the 24 hours in the card of a tile, as observers use for a star: how long the trip takes when one leaves in that hour. From values the page already holds."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "hours", label: "Best hour to leave", options: [{ key: "off", label: "Off" }, { key: "on", label: "Chart in the card" }], default: "off", look: "Tap the map, best far away from your places: the card shows how long the trip takes for each hour of leaving." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("lines[0] += daypartLineOf(selection.tile);", "lines[0] += hoursChartOf(selection.tile) || daypartLineOf(selection.tile);"),
  ("// The tile's time in each part of the day, once every place is in.\n", r'''// Trial "best hour to leave": the time for each hour of leaving, once every place is in. Hours that do not count in the value are pale.
function hoursChartOf(tile) {
  if (trialChoice("hours") !== "on" || longestShown() || !shares || valueAt(tile) === null || jobsAt(tile).length < wantedJobs().length || regionMap.isApartAt(tile)) return "";
  const times = Array.from({ length: 24 }, (_, hour) => regionMap.valueForShares(tile, Float64Array.from({ length: 24 }, (_, other) => (other === hour ? 1 : 0))));
  const known = times.filter((time) => time === time), counted = times.filter((time, hour) => shares[hour] > 0 && time === time);
  if (!counted.length) return "";
  // The good hours, as observers name the window in which a star stands well: the longest run of hours (also over midnight) hardly slower than the middle one of the hours that count.
  const most = Math.max(...known), sorted = times.filter((time, hour) => shares[hour] > 0).map((time) => (time === time ? time : Infinity)).sort((one, other) => one - other), middle = sorted[Math.floor((sorted.length - 1) / 2)], limit = Math.max(middle + 20, 1.15 * middle), isGood = (hour) => times[hour % 24] <= limit, clock = (hour) => (hour % 24) + ":00";
  let from = 0, length = 0;
  for (let start = 0; start < 24; start++) { let run = 0; while (run < 24 && isGood(start + run)) run++; if (run > length) { from = start; length = run; } }
  const inside = Array.from({ length }, (_, step) => times[(from + step) % 24]), others = times.filter((time, hour) => (hour - from + 24) % 24 >= length);
  const mean = inside.reduce((sum, time) => sum + time, 0) / length;
  // Said only where it helps: some hour that counts is not good, or another one costs an hour more. From the places one leaves there, to the places here.
  const outside = others.some((time) => time !== time) ? Infinity : Math.max(0, ...others), helps = length < 24 && (outside > mean + 60 || times.some((time, hour) => shares[hour] > 0 && (hour - from + 24) % 24 >= length));
  const start = state.direction === "to" ? "here" : countedJobs.length === 1 && countedJobs[0].name.length <= 24 ? escapeText(countedJobs[0].name) : countedJobs.length === 1 ? "your place" : "your places";
  const text = !helps ? "" : "Good hours to leave " + start + ": <b>" + clock(from) + " to " + clock(from + length) + "</b>, " + (Math.max(...inside) > 1.4 * Math.min(...inside) ? minutesText(Math.min(...inside)) + " to " + minutesText(Math.max(...inside)) : "about " + minutesText(mean)) + ". Otherwise up to " + (outside === Infinity ? "a day or more" : minutesText(outside)) + ".";
  const words = "Travel time by the hour of leaving " + (state.direction === "to" ? "here" : countedJobs.length === 1 ? "your place" : "your places") + ". " + times.map((time, hour) => clock(hour) + ": " + minutesText(time)).join(", ") + ".";
  const bars = times.map((time, hour) => { const isKnown = time === time; return "<i title=\"" + clock(hour) + " to " + clock(hour + 1) + ": " + minutesText(time) + "\"" + (shares[hour] > 0 ? "" : " class=\"notCounted\"") + " style=\"height:" + (isKnown ? Math.max(4, 100 * time / most) : 100).toFixed(0) + "%;background:" + (isKnown ? colourOf(time) : NO_CONNECTION_COLOUR) + "\"></i>"; }).join("");
  return "<span class=\"hoursChart\"><span class=\"hoursBars\" role=\"img\" aria-label=\"" + escapeText(words) + "\">" + bars + "</span><span class=\"hoursAxis\" aria-hidden=\"true\"><i data-hour=\"0\"></i><i data-hour=\"6\"></i><i data-hour=\"12\"></i><i data-hour=\"18\"></i><i data-hour=\"24 h\"></i></span>" + text.replace(/\d (h|min)( (?=\d))?/g, (found) => found.replaceAll(" ", "\u00a0")) + "</span>";
}
// The tile's time in each part of the day, once every place is in.
''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as style: style.write(r'''/* Trial "best hour to leave". */
.hoursChart { display: block; margin: 6px 0; }
.hoursChart + br { display: none; }
.hoursBars { display: flex; align-items: flex-end; gap: 1px; height: 44px; border-bottom: 1px solid var(--muted); }
.hoursBars i { flex: 1; min-width: 0; box-shadow: inset 0 0 0 1px rgba(11, 11, 11, 0.25); }
.hoursBars i.notCounted { opacity: 0.35; }
.hoursAxis { display: flex; justify-content: space-between; color: var(--muted); font-size: 12px; }
.hoursAxis i { font-style: normal; }
.hoursAxis i::before { content: attr(data-hour); }
''')
