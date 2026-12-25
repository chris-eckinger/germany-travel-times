"""Trial "quicker for everybody": python3 -I for_everybody.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
A twin of the Sun has to be like it in every value, not on average. While the map is compared with "here" and several places count, tiles that are
quicker on average but over ten minutes longer for one of the places are grey instead of blue."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "whom", label: "Quicker for whom?", options: [{ key: "off", label: "On average" }, { key: "on", label: "Grey where somebody loses" }], default: "off", look: "With two or more places, tap a tile and press Where is it quicker than here? Blue is then good for everybody." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("several.js", [("    // Per tile what valueOf(times, weights, count) makes", '''    // Per tile 1 where one of the places takes more than so many minutes longer than its own time at "here" (hereTimes: one per key).
    losers(keys, parts, hereTimes, minutes) {
      const all = keys.map((key) => listsOf(key, parts)), found = new Uint8Array(all[0][0].length);
      for (let tile = 0; tile < found.length; tile++) for (let place = 0; place < all.length; place++) if (!(timeAt(all[place], parts, tile) - hereTimes[place] <= minutes)) { found[tile] = 1; break; }
      return found;
    },
    // Per tile what valueOf(times, weights, count) makes''')]),
 changed("regionmap.js", [
  ("chunk.colours = shown.coloursOf(values);", "chunk.colours = shown.coloursOf(values, losersOf(chunk));"),
  ("  function coloursOf(chunk) { const values", '''  // Trial "quicker for everybody": shown.whom = { parts, keys, times, minutes } or nothing. The marks stay with a chunk that lets go of its hours (makeSmall).
  function losersOf(chunk) {
    const whom = shown.whom; if (!whom) return null;
    const mark = [viewName, shown.mark, chunk.sums ? chunk.placesMark : markOfTarget(), whom.times.join()].join("|");
    if (chunk.losersFor === mark) return chunk.losers;
    if (!chunk.sums || !whom.keys.every((key) => chunk.minutes.has(key))) return null;
    chunk.losersFor = mark; return chunk.losers = timesOf(chunk, whom.parts).losers(whom.keys, whom.parts, whom.times, whom.minutes);
  }
  function coloursOf(chunk) { const values'''),
  ("    if (isLong() || !isUpToDate(chunk) || !valuesOf(chunk) || chunk.asked.size) return false;", "    if (isLong() || !isUpToDate(chunk) || !valuesOf(chunk) || chunk.asked.size || shown.forEach && !losersOf(chunk)) return false;")]),
 changed("compare.js", [("export const COMPARE_BORDERS =", '''// Trial "quicker for everybody": quicker on average, but longer by more than so many minutes for one of the places.
export const ONE_LOSES_COLOUR = "#8d8d8d", ONE_LOSES_MINUTES = 10;
export const COMPARE_BORDERS =''')]),
 changed("main.js", [
  ("import { compareNumbersOf,", "import { ONE_LOSES_COLOUR, ONE_LOSES_MINUTES, compareNumbersOf,"),
  ("[...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...COMPARE_COLOURS", "[...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...COMPARE_COLOURS, ONE_LOSES_COLOUR"),
  ("const timeText = (minutes) =>", '''// Trial "quicker for everybody": only on average and for several places, each with a time at "here".
const comparesForEach = () => trialChoice("whom") === "on" && Boolean(here) && acrossPlaces === "average" && wantedJobs().length > 1 && placeTimesReady();
function whomShown() {
  if (!comparesForEach() || !regionMap || countedJobs.length < wantedJobs().length || valueAt(here.tile) === null) return null;
  const parts = partsThatCount(), keys = countedKeys(), times = keys.map((key) => regionMap.timeAt(key, here.tile, parts));
  return keys.length > 1 && times.every((time) => time === time) ? { parts, keys, times, minutes: ONE_LOSES_MINUTES } : null;
}
const timeText = (minutes) =>'''),
  ("  const comparedWith = hereValue(), within = filterInForce()", "  const comparedWith = hereValue(), within = filterInForce(), whom = comparedWith === comparedWith ? whomShown() : null"),
  ('"compared with " + comparedWith : "")', '"compared with " + comparedWith + (whom ? " for each " + whom.keys.join() + " " + whom.times.join() : "") : "")'),
  ("  shown.coloursOf = (values) => {", "  shown.whom = whom; shown.forEach = comparesForEach(); if (shown.forEach) shown.mark += \"|for each, from \" + here.tile;          // so that areas with only their averages are asked for again\n  shown.coloursOf = (values, losers) => {"),
  ("    if (within) for (let tile = 0; tile < numbers.length; tile++) if (!(values[tile] < within))", "    if (whom && losers) for (let tile = 0; tile < numbers.length; tile++) if (losers[tile] && values[tile] - comparedWith < -10) numbers[tile] = NOT_YET_NUMBER + 1 + COMPARE_COLOURS.length;\n    if (within) for (let tile = 0; tile < numbers.length; tile++) if (!(values[tile] < within))"),
  ('  element("compareScale").hidden = !isComparing();', '''  element("compareScale").hidden = !isComparing();
  let loses = element("compareLoses"); if (!loses) { loses = document.createElement("div"); loses.id = "compareLoses"; element("compareSentence").after(loses); }
  loses.innerHTML = isComparing() && whomShown() ? "<span class=\\"swatch\\" style=\\"background:" + ONE_LOSES_COLOUR + "\\"></span> <b>Grey:</b> quicker on average, but over " + ONE_LOSES_MINUTES + " min longer for " + (countedJobs.length > 2 ? "at least one place." : "one of the two.") : "";''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
