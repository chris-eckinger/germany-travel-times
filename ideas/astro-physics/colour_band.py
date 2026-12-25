"""Trial "one colour": python3 -I colour_band.py <folder with main.js>. Fits docs/page of 29edef6, alone or with the other trials (after waiting_colours.py, summit_minutes.py and spread_play.py, before blink.py).
A tap on a part of the legend leaves only the tiles of that part in colour, as a narrow filter lets a telescope see one colour of light."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "band", label: "Tap the legend", options: [{ key: "off", label: "Off" }, { key: "on", label: "One part alone" }], default: "off", look: "Tap a part of the legend, for example 1–2 h: only those tiles stay in colour. Tap it again for all." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("// The colours behind the numbers: the scale,", '''// Trial "one colour": the part of the legend that alone stays in colour (its place in the legend), or -1.
let chosenBand = -1;
const BAND_OF_NUMBER = [...COLOUR_RANGES.flatMap((range, number) => range.colours.map(() => number)), COLOUR_RANGES.length];
const bandInForce = () => (trialChoice("band") === "on" && !isComparing() && hasValues() && !state.filterMinutes ? chosenBand : -1);      // the slider and this one: whichever was used last
const bandLabel = (band) => (band < COLOUR_RANGES.length ? COLOUR_RANGES[band].label : settings.noConnectionLabel);
function chooseBand(band) { chosenBand = band === bandInForce() ? -1 : band; if (chosenBand >= 0 && state.filterMinutes) { state.filterMinutes = 0; persist(); } showValues(true); drawHexagons(true); renderLegend(); }
function renderBand() {
  if (trialChoice("band") !== "on") return;
  const scale = element("legendScale"), inForce = bandInForce();
  let line = document.getElementById("bandLine");
  if (!line) {
    line = document.createElement("button"); line.type = "button"; line.id = "bandLine"; line.onclick = () => chooseBand(-1); scale.after(line);
    [...scale.children].forEach((part, band) => {
      part.classList.add("bandChoice"); part.tabIndex = 0; part.setAttribute("role", "button"); part.setAttribute("aria-label", "Only " + bandLabel(band)); part.onclick = () => { if (hasValues()) chooseBand(band); };
      part.onkeydown = (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); part.click(); } };
    });
  }
  [...scale.children].forEach((part, band) => { part.classList.toggle("bandAside", inForce >= 0 && inForce !== band); part.setAttribute("aria-pressed", String(inForce === band)); });
  line.hidden = inForce < 0;
  if (inForce >= 0) line.innerHTML = "<b>Only " + bandLabel(inForce) + "</b>, the rest is <span class=\\"swatch\\" style=\\"background:" + settings.filterRestColour + "\\"></span> grey. <u>Show all</u>";
}
// The colours behind the numbers: the scale,'''),
  ("  slider.oninput = () => { ", "  slider.oninput = () => { chosenBand = -1; "),
  ("within = filterInForce();\n  const groupsOfPlaces", "within = filterInForce(), band = bandInForce();\n  const groupsOfPlaces"),
  ('"compared with " + comparedWith : "") + "|" + within;', '"compared with " + comparedWith : "") + "|" + within + "|" + band;'),
  ("SHOWN_COLOURS.join(), within].join(\"|\");", "SHOWN_COLOURS.join(), within, ...(band < 0 ? [] : [\"only \" + band])].join(\"|\");"),
  ("    return numbers;\n  };\n  drawHexagons(!quietly);", "    if (band >= 0) for (let tile = 0; tile < numbers.length; tile++) if (BAND_OF_NUMBER[numbers[tile]] !== band) numbers[tile] = ALL_COLOURS.length;\n    return numbers;\n  };\n  drawHexagons(!quietly);"),
  ("  const wanted = wantedJobs().length, apart = element(\"legendApart\")", "  renderBand();\n  const wanted = wantedJobs().length, apart = element(\"legendApart\")"),
 ]),
]
# With the trials "minutes at the summits" and "save as picture": no numbers on grey tiles, and the picture says what it shows.
name, text = results[1]
text = text.replace("(!within || value < within))", "(!within || value < within) && (bandInForce() < 0 || BAND_OF_NUMBER[colourNumbersOf([value])[0]] === bandInForce()))")
text = text.replace("    if (filterInForce()) lines.push(\"Only tiles within", "    if (bandInForce() >= 0) lines.push(\"In colour only: \" + bandLabel(bandInForce()) + \".\");\n    if (filterInForce()) lines.push(\"Only tiles within")
results[1] = name, text
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as style: style.write('''/* Trial "one colour". */
.bandChoice { cursor: pointer; padding: 4px 0; margin: -4px 0; } .bandAside { opacity: 0.35; } #bandLine[hidden] { display: none; } body.comparing #bandLine { display: none; }
#bandLine { display: block; width: 100%; min-height: 28px; margin-top: 3px; padding: 0; border: 0; background: none; font: inherit; font-size: 12px; color: var(--ink); text-align: left; }
''')
