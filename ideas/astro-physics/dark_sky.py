"""Trial "dark sky": python3 -I dark_sky.py <folder with main.js>, then copy sky.bin beside main.js. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
Tiles whose night sky is bright are grey, so what keeps its colour is how long it takes to the stars. The brightness is estimated from residents (skyglow.py), Germany only."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "stars", label: "Dark sky", options: [{ key: "off", label: "Off" }, { key: "on", label: "Only where the sky is dark" }], default: "off", look: "How far is it to the Milky Way? Tap a tile for its sky. Then turn the direction round: do you get home at night?" },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("regionmap.js", [("chunk.coloursFor = mark;", "if (shown.sky) shown.sky(chunk.geometry, chunk.colours); chunk.coloursFor = mark;")]),
 changed("main.js", [
  ("const timeText = (minutes) =>", '''// Trial "dark sky": sky.bin has one byte per 0.0125 x 0.02 degrees of Germany: 0 = not Germany, else 1 + 25 * log2(sky / natural sky).
// Up to 1.5 times the natural brightness a sky counts as dark; from about 5 times the Milky Way is gone (light atlas, Falchi and others 2016).
const DARK_SKY = 1.5, NO_MILKY_WAY = 1 + 688 / 174; let skyBytes = null, skyAsked = false;
function loadSky() {
  if (skyAsked || trialChoice("stars") !== "on") return; skyAsked = true;
  fetch(new URL("sky.bin", import.meta.url)).then((answer) => new Response(answer.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()).then((bytes) => { skyBytes = new Uint8Array(bytes); if (regionMap) showValues(true); }).catch(() => { /* the map stays as it is */ });
}
function skyAt(latitude, longitude) { const row = Math.floor((55.1 - latitude) / 0.0125), column = Math.floor((longitude - 5.8) / 0.02), byte = row >= 0 && row < 640 && column >= 0 && column < 470 ? skyBytes[row * 470 + column] : 0; return byte ? 2 ** ((byte - 1) / 25) : 0; }
function greyBrightSky(geometry, numbers) {
  if (!geometry.isBright) {
    const own = geometry.drawn[Math.max(...Object.keys(geometry.drawn))], bright = geometry.isBright = new Uint8Array(numbers.length);
    for (let tile = 0; tile < bright.length; tile++) bright[tile] = skyAt(own.latitudeE7 ? own.latitudeE7[tile] / 1e7 : Math.atan(Math.exp(own.heights[tile])) * 360 / Math.PI - 90, own.longitudeE7[tile] / 1e7) > DARK_SKY ? 1 : 0;
  }
  for (let tile = 0; tile < numbers.length; tile++) if (geometry.isBright[tile]) numbers[tile] = ALL_COLOURS.length;
}
function skyLineOf({ latitude, longitude }) {
  const sky = skyBytes ? skyAt(latitude, longitude) : 0; if (!sky) return "";
  return "Night sky: " + (sky <= DARK_SKY ? "dark, a good place for the Milky Way" : sky < NO_MILKY_WAY ? "somewhat bright, the Milky Way is less clear" : "too bright for the Milky Way") + " (estimated from residents)";
}
const timeText = (minutes) =>'''),
  ("  shown.pictureMark = isLongest ||", "  loadSky(); if (skyBytes) { shown.sky = greyBrightSky; shown.coloursMark += \"|dark sky\"; }\n  shown.pictureMark = trialChoice(\"stars\") === \"on\" || isLongest ||"),
  ('  element("selectionValues").innerHTML = lines.join("<br>");', '  if (skyLineOf(selection)) lines.push(skyLineOf(selection));\n  element("selectionValues").innerHTML = lines.join("<br>");'),
  ('  if (countedJobs.length < wanted) parts.push("So far', '''  if (skyBytes) {
    let line = document.getElementById("skyNote"); if (!line) { line = document.createElement("div"); line.id = "skyNote"; note.after(line); }
    line.innerHTML = "<span class=\\"swatch\\" style=\\"background:" + settings.filterRestColour + "\\"></span> <b>Grey:</b> bright night sky. Estimated from residents, not measured; Germany only.";
  }
  if (countedJobs.length < wanted) parts.push("So far'''),
 ]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
