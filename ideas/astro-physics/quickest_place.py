"""Trial "quickest place": python3 -I quickest_place.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
A third position of the switch "On average / Longest trip": each tile shows the time of the place that is quickest from there, as astronomers
divide space into the areas from which everything flows to the same goal. For goals of which one is enough: airports, offices, clinics."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "nearest", label: "Quickest place", options: [{ key: "off", label: "Off" }, { key: "on", label: "Third position of the switch" }], default: "off", look: "Add two or three airports and choose Quickest place: which one is quickest from where?" },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("several.js", [("    // Per tile what valueOf(times, weights, count) makes", '''    // Per tile the time of the place that is quickest; places without a connection do not count, NaN = none has one. Weights do not count here.
    quickest(keys, parts) {
      const all = keys.map((key) => listsOf(key, parts)), values = new Float32Array(all[0][0].length);
      for (let tile = 0; tile < values.length; tile++) { let least = Infinity; for (const lists of all) { const time = timeAt(lists, parts, tile); if (time < least) least = time; } values[tile] = least === Infinity ? NaN : least; }
      return values;
    },
    // Per tile what valueOf(times, weights, count) makes''')]),
 changed("regionmap.js", [("timesOf(chunk, shown.longest.parts).longest(keys, shown.longest.parts)", 'timesOf(chunk, shown.longest.parts)[shown.longest.isQuickest ? "quickest" : "longest"](keys, shown.longest.parts)')]),
 changed("compare.js", [("export function compareSentence(here, places, isTo, isLongest) {", '''export function compareSentence(here, places, isTo, isLongest, isQuickest) {
  if (isQuickest) return "<b>Blue:</b> the quickest of your places is closer than " + (isTo ? "from " : "to ") + here + ". <b>Orange:</b> farther.";''')]),
 changed("main.js", [
  ('const longestShown = () => acrossPlaces === "longest" && placeTimesReady();', '''const longestShown = () => acrossPlaces === "longest" && placeTimesReady();
// Trial "quickest place": one place is enough, the quickest from each tile.
const quickestShown = () => acrossPlaces === "quickest" && placeTimesReady();
const acrossChoices = () => (trialChoice("nearest") === "on" ? [...ACROSS_PLACES, { key: "quickest", label: "Quickest place" }] : ACROSS_PLACES);'''),
  ('state.direction === "to", longestShown())', 'state.direction === "to", longestShown(), quickestShown())'),
  ("const isLongest = longestShown(), parts = isLongest ? partsThatCount() : null;", "const isQuickest = quickestShown(), isLongest = longestShown() || isQuickest, parts = isLongest ? partsThatCount() : null;"),
  ('(isLongest ? "|longest" : ""), shares, longest: isLongest ? { parts } : null,', '(isQuickest ? "|quickest" : isLongest ? "|longest" : ""), shares, longest: isLongest ? { parts, isQuickest } : null,'),
  ('(longestShown() ? "Longest trip compared with " : "Compared with ")', '(longestShown() ? "Longest trip compared with " : quickestShown() ? "Quickest place compared with " : "Compared with ")'),
  ('(longestShown() ? "Longest trip " + (state.direction === "to" ? "to" : "from") : state', '(longestShown() ? "Longest trip " + (state.direction === "to" ? "to" : "from") : quickestShown() ? (state.direction === "to" ? "To" : "From") + " the quickest of" : state'),
  ('  if (longestShown()) parts.unshift("Each tile shows the time of whoever travels longest.");', '  if (longestShown()) parts.unshift("Each tile shows the time of whoever travels longest.");\n  if (quickestShown()) parts.unshift("Each tile shows the time of the place that is quickest from there. The others do not count.");'),
  ('(longestShown() ? " for the longest trip, on average" : " on average")', '(longestShown() ? " for the longest trip, on average" : quickestShown() ? " for the quickest place, on average" : " on average")'),
  ("    // Longest first, each with a bar", "    if (quickestShown() && !isComparing()) each.reverse();\n    // Longest first, each with a bar"),
  ("  if (longestShown() || state.activeDaypart >= 0 || valueAt(tile) === null", "  if (longestShown() || quickestShown() || state.activeDaypart >= 0 || valueAt(tile) === null"),
  ('!(acrossPlaces === "longest" && isSeveralOn(countedJobs.length))', '!(acrossPlaces !== "average" && isSeveralOn(countedJobs.length))'),
  ("renderSwitch(across, ACROSS_PLACES, acrossPlaces,", "renderSwitch(across, acrossChoices(), acrossPlaces,")]),
]
# Sentences of the trials hours_chart.py and save_picture.py, where they are there: both speak of all places together.
main = dict(results)["main.js"]
for old, new in [('trialChoice("hours") === "off" || longestShown()', 'trialChoice("hours") === "off" || quickestShown() || longestShown()'),
                 ('return length === 24 ? "" : !length ?', 'return length === 24 || quickestShown() ? "" : !length ?'),
                 ('const title = (longestShown() ? "Longest trip " : "How long ") + (state.direction === "to" ? "to " : "from ") + who,', 'const title = (longestShown() ? "Longest trip " : "How long ") + (state.direction === "to" ? "to " : "from ") + (quickestShown() ? "the quickest of " : "") + who,'),
                 ("if (names.length > 1 && !longestShown()) lines.push(", 'if (quickestShown()) lines.push("Each tile shows the time of the place that is quickest from there."); else if (names.length > 1 && !longestShown()) lines.push(')]:
    main = main.replace(old, new)
for name, text in {**dict(results), "main.js": main}.items(): open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
