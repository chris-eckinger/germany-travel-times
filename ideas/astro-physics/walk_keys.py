"""Trial "walk": python3 -I walk_keys.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
The map can be walked with the keyboard. While it has the keyboard, a ring marks the middle; after every step with the arrow keys a line under it, read out by screen readers, says the time
there, then the place. Enter opens the card of that tile, H says where one is. With "and tones" a short tone comes first: the longer the trip, the lower."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "walk", label: "Map by keyboard", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "says the time" }, { key: "tones", label: "and tones" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "walk": the time at the middle of the map, for everybody who moves it with the keyboard.
let walkZoom = null, walkRing = null, walkRound = 0, walkSound = null;
const WALK_HELP = "Map. Arrow keys move, plus and minus zoom, Enter opens the place in the middle, H says where you are.";
function setUpWalk() {
  const { map } = mapView, canvas = map.getCanvas(), isOn = () => trialChoice("walk") !== "off";
  walkRing = document.createElement("div"); walkRing.id = "walkRing"; walkRing.hidden = true; walkRing.innerHTML = '<i aria-hidden="true"></i><span role="status"></span>'; map.getContainer().append(walkRing);
  let byKey = false;
  // Without the role "application" a screen reader keeps the arrow keys for itself.
  const prepare = () => { if (isOn()) { canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", WALK_HELP); } else { canvas.setAttribute("role", "region"); canvas.setAttribute("aria-label", "Map"); walkRing.hidden = true; } };
  prepare(); addEventListener("hashchange", () => setTimeout(prepare)); canvas.addEventListener("focus", () => { prepare(); walkZoom = map.getZoom(); });
  canvas.addEventListener("blur", () => { byKey = false; walkRing.hidden = true; }); canvas.addEventListener("pointerdown", () => { byKey = false; walkRing.hidden = true; });
  canvas.addEventListener("keydown", (event) => {
    if (!isOn() || !tiles || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^(Arrow|[+=_-]$)/.test(event.key)) { byKey = true; walkRing.hidden = false; }
    else if (event.key === "Enter") { event.preventDefault(); const { lat, lng } = map.getCenter(); selectPoint(lat, lng, "", false); }
    else if (event.key.toLowerCase() === "h") { byKey = true; walkRing.hidden = false; tellMiddle(true); }
  });
  map.on("moveend", () => { if (byKey && document.activeElement === canvas) tellMiddle(false); });
}
// While the map is still calculating or loading there, it waits up to five seconds before it says so.
async function tellMiddle(withWay) {
  const round = ++walkRound, { map } = mapView, { lat, lng } = map.getCenter(); let tile = -1, value = null;
  await new Promise((resolve) => setTimeout(resolve, 120));                     // steps in quick succession: only the last is told
  for (let waited = 0; round === walkRound; waited += 150) {
    tile = tiles.isKnownAt(lat, lng) ? tiles.at(lat, lng) : -1; value = tile >= 0 ? valueAt(tile, true) : null;
    if ((value !== null && value !== undefined) || waited >= (countedJobs.length ? 5000 : 0)) break;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  if (round !== walkRound) return;
  const name = tile >= 0 ? nameOfTile(tile) : "", time = tile < 0 ? "No tile here: water or outside the map" : !countedJobs.length ? "No place chosen yet" : value === null || value === undefined ? "Not ready yet" : value !== value ? "No connection within 24 hours" : timeText(value);
  // After zooming the place is the same; new is how far a step goes (100 pixels).
  let way = "", zoom = map.getZoom(); const step = 100 * 78271.5 * Math.cos(lat * Math.PI / 180) / 2 ** zoom / 1000;
  if (walkZoom !== null && Math.abs(zoom - walkZoom) > 0.05) way = ". One step: " + (step < 10 ? step.toFixed(1) : Math.round(step)) + " km";
  walkZoom = zoom;
  if (withWay && state.places.length) {
    const [north, east] = tiles.point(state.places[0].tile).map((degrees) => degrees / 1e7), up = (lat - north) * 111.2, right = (lng - east) * 111.2 * Math.cos(lat * Math.PI / 180), distance = Math.round(Math.hypot(up, right));
    way += ". " + (distance < 1 ? "At " : distance + " km " + ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round((Math.atan2(right, up) * 180 / Math.PI + 360) / 45) % 8] + " of ") + (/\\u00b0/.test(state.places[0].name || "\u00b0") ? "your first place" : state.places[0].name);
  }
  if (trialChoice("walk") === "tones" && value === value && value !== null && value !== undefined) walkTone(value);
  walkRing.querySelector("span").textContent = time + (name ? ", " + name.replace(/^Near /, "near ") : "") + way;
}
// Two octaves: 15 minutes is high, a day low; every doubling of the time goes down by the same step.
function walkTone(minutes) {
  try {
    walkSound = walkSound || new AudioContext(); const now = walkSound.currentTime, tone = walkSound.createOscillator(), loud = walkSound.createGain(), share = Math.max(0, Math.min(1, Math.log2(minutes / 15) / Math.log2(96)));
    tone.frequency.value = 880 * 2 ** (-2 * share); loud.gain.setValueAtTime(0, now); loud.gain.linearRampToValueAtTime(0.15, now + 0.01); loud.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    tone.connect(loud).connect(walkSound.destination); tone.start(now); tone.stop(now + 0.27); globalThis.walkToneHeard = tone.frequency.value;
  } catch (error) { /* no sound here: the words say it all */ }
}
function switchesChanged() {''')
change("main.js", "  renderTrials(); placePanelParts();", "  setUpWalk(); renderTrials(); placePanelParts();")
style = (folder / "style.css").read_text(encoding="utf-8")
new["style.css"] = style + '''
/* Trial "walk" */
#walkRing { position: absolute; left: 50%; top: 50%; z-index: 2; pointer-events: none; }
#walkRing[hidden] { display: none; }
#walkRing i { position: absolute; width: 22px; height: 22px; margin: -14px; border: 3px solid #0b0b0b; border-radius: 50%; box-shadow: 0 0 0 2px #fff, inset 0 0 0 2px #fff; }
#walkRing span { position: absolute; top: 20px; transform: translateX(-50%); width: max-content; max-width: 260px; padding: 3px 9px; border-radius: 8px; background: #fff; color: #1a1a1a; box-shadow: 0 1px 5px #0005; text-align: center; }
#walkRing span:empty { display: none; }
'''
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
print("changed: " + ", ".join(new))
