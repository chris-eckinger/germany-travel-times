# Trial "spread": a button beside "Show tiles" plays the filter from the shortest time to all, as light spreads from a flash.
#     python3 -I spread_play.py FOLDER_OF_THE_PAGE        fits docs/page of 29edef6; changes settings.js, regionmap.js, main.js, style.css
import sys, pathlib, re
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text()
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "spread", label: "Play the map", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a play button" }] }'
source = (folder / "settings.js").read_text()
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
# The time within which a share of the tiles of the regions in view is reached (every 16th tile is looked at).
change("regionmap.js", "  function range() {", '''  function timeForShare(share) {
    const seenValues = [];
    for (const chunk of everyChunk()) if (chunk.wasInView && isUpToDate(chunk) && valuesOf(chunk)) for (let tile = 0; tile < chunk.values.length; tile += 16) { const value = chunk.values[tile]; if (value === value) seenValues.push(value); }
    if (!seenValues.length) return Infinity;
    return Float64Array.from(seenValues).sort()[Math.floor(share * (seenValues.length - 1))];
  }
  function range() {''')
change("regionmap.js", "setShown, paint, range,", "setShown, paint, timeForShare, range,")
change("main.js", "// The filter slider: one position per time that changes something", '''// Trial "spread": the filter runs by itself from the shortest time to where it was. Nothing is stored while it runs; touching the
// slider or pressing again ends it, and so does any change of the values shown. The clock runs evenly, up to the time that covers
// 95% of the regions in view; the slowest places then come at once.
let playing = null;
const PLAY_MILLISECONDS = 6000;
function stopPlaying() { if (!playing) return; const { before } = playing; cancelAnimationFrame(playing.frame); playing = null; state.filterMinutes = before; renderFilter(); showValues(true); drawHexagons(true); }
function playSpread() {
  if (playing) { stopPlaying(); return; }
  const choices = filterChoices(), before = state.filterMinutes, last = filterInForce() ? choices.indexOf(filterInForce()) : choices.length - 1;
  if (last < 1) return;
  const until = Math.min(choices[last], Math.max(choices[1], regionMap.timeForShare(0.95))), start = performance.now(), run = playing = { before, frame: 0, shown: -1, pictures: 0 };
  const next = () => {
    if (playing !== run) return;
    const share = (performance.now() - start) / PLAY_MILLISECONDS, found = choices.findIndex((choice) => choice >= share * until), at = share >= 1 || found < 0 ? last : found;
    if (at >= last || regionMap.range().largest === 0 || !hasValues()) { stopPlaying(); return; }
    if (at !== run.shown) { run.shown = at; run.pictures++; state.filterMinutes = choices[at]; renderFilter(); showValues(true); drawHexagons(true); }
    run.frame = requestAnimationFrame(next);
  };
  renderFilter(); next();
}
function renderPlay() {
  let button = element("playSpread"); const row = element("filterSlider").closest(".filterRow");
  if (!button) { button = document.createElement("button"); button.type = "button"; button.id = "playSpread"; button.onclick = (event) => { event.preventDefault(); playSpread(); }; row.insertBefore(button, element("filterValue")); }
  button.hidden = trial.choices.spread !== "on" || filterChoices().length < 2;
  button.textContent = playing ? "■" : "▶"; button.setAttribute("aria-label", playing ? "Stop" : "Play: how far you get as time passes"); button.title = button.getAttribute("aria-label");
}
// The filter slider: one position per time that changes something''')
change("main.js", "  slider.oninput = () => { const chosen", "  renderPlay();\n  slider.oninput = () => { if (playing) { cancelAnimationFrame(playing.frame); playing = null; } const chosen")
change("main.js", "function switchesChanged() { persist();", "function switchesChanged() { stopPlaying(); persist();")
change("main.js", "filterMinutes: state.filterMinutes, prepareViews", "filterMinutes: playing ? playing.before : state.filterMinutes, prepareViews")
new["style.css"] = (folder / "style.css").read_text() + "\n#playSpread { width: 30px; height: 26px; padding: 0; font-size: 12px; line-height: 1; border: 1px solid var(--border); border-radius: 6px; background: #fff; color: var(--ink); }\n"
for name, text in new.items(): (folder / name).write_text(text)
print("changed: " + ", ".join(new))
