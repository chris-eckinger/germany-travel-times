"""Puts the trial "old colours, faded" into a folder of the page: python3 -I waiting_colours.py <folder with main.js>.
Stops without changing anything when the code no longer looks as expected (fits docs/trial of 527a2ae)."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
results = [
 changed("settings.js", [
  ("export const TRIALS = [];", '''export const TRIALS = [
  { key: "waiting", label: "While another direction or day is calculated", options: [{ key: "grey", label: "Grey" }, { key: "faded", label: "Old colours, faded" }], default: "grey", look: "Switch the direction or the day and watch the map until it is finished." },
];'''),
  ('  notCalculatedYetColour: "#d3d2cc",', '  oldColourShare: 0.4,                               // how much of its colour a tile keeps while another direction or day is calculated; the rest is grey\n  notCalculatedYetColour: "#d3d2cc",')]),
 changed("regionmap.js", [
  ("  function want(jobs) {\n", '  // oldColours: with shown.keepsOld the colours of the direction or day before stay, faded, until those of the new one are there.\n  let placesBefore = "";\n  function want(jobs) {\n'),
  ("    target = new Map(jobs.map((job) => [job.key, job]));\n", '    const placesNow = jobs.map((job) => job.tile + "*" + job.weight).sort().join(), isSamePlaces = placesNow === placesBefore; placesBefore = placesNow;\n    if (!isSamePlaces) for (const chunk of everyChunk()) chunk.oldColours = null;\n    target = new Map(jobs.map((job) => [job.key, job]));\n'),
  ("if (nextView !== viewName) { viewName = nextView; for (const chunk of everyChunk()) { chunk.values", "if (nextView !== viewName) { viewName = nextView; for (const chunk of everyChunk()) { if (isSamePlaces && shown.keepsOld) chunk.oldColours = chunk.colours || chunk.oldColours; chunk.values"),
  ("const mark = shown.coloursMark; if (chunk.coloursFor", "chunk.oldColours = null; const mark = shown.coloursMark; if (chunk.coloursFor"),
  ("  function paint({ colours, waitingNumber }, evenIfUnmoved", "  function paint({ colours, waitingNumber, oldFrom }, evenIfUnmoved"),
  ("      let ready = 6;\n", "      let ready = 6; const isOld = (one) => Boolean(one && one.oldColours) && !(held.a && held.a.geometry && (valuesOf(held.a) || pictureOf(held.a)));   // a region is old or new, never both\n"),
  ("!valuesOf(one) && !pictureOf(one))) break;", "!valuesOf(one) && !pictureOf(one) && !isOld(one))) break;"),
  ("if (held[name] && held[name].geometry) pieces.push({ chunk: held[name], ready });", "if (held[name] && held[name].geometry) pieces.push({ chunk: held[name], ready, isOld: isOld(held[name]) });"),
  ("for (const { chunk, ready } of pieces) {\n", "for (const { chunk, ready, isOld } of pieces) {\n"),
  ("coloured += length; } else numbers.fill(waitingNumber, at, at + length);", "coloured += length; } else if (isOld) for (let tile = 0; tile < length; tile++) numbers[at + tile] = oldFrom + chunk.oldColours[tile]; else numbers.fill(waitingNumber, at, at + length);"),
  ("    hasApart: () => [", "    hasOld: () => !isComplete() && [...everyChunk()].some((chunk) => chunk.oldColours && isOnMap(chunk.region)), hasApart: () => [")]),
 changed("main.js", [
  ("not calculated yet.\";\n    return;", "not calculated yet.\" + (regionMap && regionMap.hasOld() ? OLD_COLOURS_TEXT : \"\");\n    return;"),
  ("  note.innerHTML = parts.join(\" \");\n", "  note.innerHTML = parts.join(\" \") + (regionMap.hasOld() ? OLD_COLOURS_TEXT : \"\");\n"),
  ("function renderLegend() {\n", "const OLD_COLOURS_TEXT = \" Faded: as before the change.\";\nfunction renderLegend() {\n"),
  ("const SHOWN_COLOURS = [...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...COMPARE_COLOURS];", '''const NEW_COLOURS = [...ALL_COLOURS, settings.filterRestColour, settings.notCalculatedYetColour, ...COMPARE_COLOURS];
// The same colours faded, for what is still that of the direction or day before.
const partsOfColour = (colour) => colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\\d+/g).map(Number), greyParts = partsOfColour(settings.notCalculatedYetColour);
const fadedColour = (colour) => colour && "rgb(" + partsOfColour(colour).slice(0, 3).map((part, index) => Math.round(settings.oldColourShare * part + (1 - settings.oldColourShare) * greyParts[index])).join(",") + ")";
const SHOWN_COLOURS = [...NEW_COLOURS, ...NEW_COLOURS.map(fadedColour)];'''),
  ("waitingNumber: NOT_YET_NUMBER }, evenIfUnmoved, whileMoving)) return;", "waitingNumber: NOT_YET_NUMBER, oldFrom: NEW_COLOURS.length }, evenIfUnmoved, whileMoving)) return;"),
  ('coloursMark: "", coloursOf: colourNumbersOf };', 'coloursMark: "", coloursOf: colourNumbersOf, keepsOld: trialChoice("waiting") === "faded" };')])]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
print("changed:", ", ".join(name for name, _ in results))
