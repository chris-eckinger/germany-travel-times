"""Trial "night": python3 -I night.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
In the dark an observatory turns every lamp down. Panels and cards become dark; the map and the colour fields that explain it are dimmed by the same
share, so that both still match. The colours of the time ranges are not changed. "Like the device" follows the dark setting of phone or computer."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "night", label: "Night", options: [{ key: "off", label: "Off" }, { key: "auto", label: "Like the device" }, { key: "on", label: "Always dark" }], default: "off", look: "In a dark room: is the page easier on the eyes, and can you still tell the colours apart?" },'
css = '''
/* Trial "night" */
html.night { color-scheme: dark; --surface: #1d1f22; --page: #26292d; --ink: #e9e8e4; --ink2: #b9b7b0; --muted: #98968f; --grid: #383b40; --border: rgba(255, 255, 255, 0.18); --accent: #7db1f2; --failure: #ff9d94; --dimmed: 0.72; }
html.night :is(#searchInput, #locateButton, #searchResults, #selectionCard, #playSpread) { background: #1d1f22; }
html.night :is(#legend, #finderNote) { background: rgba(29, 31, 34, 0.95); }
html.night :is(button.primary, .segments button.on, .chip.on, #hourGrid button.on) { background: #2f6db8; color: #fff; border-color: #2f6db8; }
html.night .placeBadge { color: #14161a; }
html.night .searchMore { color: var(--ink2); }
html.night .frameSwatch { border-color: var(--ink); }
html.night #map { background: #000; }
html.night .maplibregl-canvas { opacity: var(--dimmed); }
html.night :is(.legendBar, .eachBar, .swatch) { filter: brightness(var(--dimmed)); }
html.night .filterRow input { background: linear-gradient(rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0.28)), var(--track); }
html.night .maplibregl-ctrl-scale { background: rgba(29, 31, 34, 0.8); color: var(--ink2); border-color: var(--ink2); }
html.night .maplibregl-ctrl-group { background: #1d1f22; }
html.night .maplibregl-ctrl-group button + button { border-top-color: #383b40; }
html.night .maplibregl-ctrl-group .maplibregl-ctrl-icon { filter: invert(1); }
html.night .maplibregl-ctrl-attrib { background: rgba(29, 31, 34, 0.9); color: var(--ink2); }
'''
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("const trialChoice = (key) => trial.choices[key];", '''const trialChoice = (key) => trial.choices[key];
// Trial "night": dark panels and a dimmed map, always or while the device is set to dark.
const deviceIsDark = matchMedia("(prefers-color-scheme: dark)");
const showNight = () => document.documentElement.classList.toggle("night", trialChoice("night") === "on" || (trialChoice("night") === "auto" && deviceIsDark.matches));
deviceIsDark.addEventListener("change", showNight);'''),
  ("  trial.on = parts.has(\"trials\") || trialsChosen().length > 0;\n  keepTrials();", "  trial.on = parts.has(\"trials\") || trialsChosen().length > 0;\n  keepTrials(); showNight();")]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as file: file.write(css)
