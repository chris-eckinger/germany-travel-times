"""Trial "report": python3 -I wrong_time.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
A quiet button "Is this time wrong?" in the card of a tile. It first says between which hours the average lies, then helps to write a report that can be checked. Nothing is sent: the visitor
sees every word and copies it. Places appear as their nearest stop, never by the visitor's own name, address or coordinates."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "report", label: "Is this time wrong?", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "button in the card" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "// The ＋ beside a search result:", '''// Trial "report": a report on a wrong time that can be checked. Only for one place: with several, nobody can say which trip is meant.
let reportFor = -1;
const stopToTell = (tile) => { const station = tiles.firstStation(tile), [latitude, longitude] = tiles.point(tile); return stations && station >= 0 ? stations.nameOf(station) : "about " + (latitude / 1e7).toFixed(1) + "\\u00b0 N, " + (longitude / 1e7).toFixed(1) + "\\u00b0 E"; };
function renderReport() {
  let box = element("reportBox");
  if (!box) {
    box = document.createElement("div"); box.id = "reportBox"; element("selectionCard").append(box);
    box.innerHTML = '<button type="button" id="reportButton" class="quiet" aria-expanded="false" aria-controls="reportForm">Is this time wrong?</button><div id="reportForm" hidden><p id="reportHours"></p><label for="reportWords">What do you know better? Best is one trip: when, with which line, how long.</label><textarea id="reportWords" rows="3" maxlength="600"></textarea><p>This would be the report. It holds the nearest stops, not your address:</p><pre id="reportText"></pre><button type="button" id="reportCopy" class="quiet">Copy the report</button><p id="reportNote" class="note" role="status">Nothing is sent from here.</p></div>';
    element("reportButton").onclick = () => { reportFor = reportFor === state.selection.tile ? -1 : state.selection.tile; element("reportWords").value = ""; renderReport(); if (reportFor >= 0) element("reportWords").focus({ preventScroll: true }); };
    element("reportWords").oninput = renderReport;
    element("reportCopy").onclick = async () => { let isCopied = false; try { await navigator.clipboard.writeText(element("reportText").textContent); isCopied = true; } catch (error) { getSelection().selectAllChildren(element("reportText")); } element("reportNote").textContent = isCopied ? "Copied. Nothing is sent from here." : "Marked above, ready to copy. Nothing is sent from here."; };
  }
  const tile = state.selection ? state.selection.tile : -1, value = tile >= 0 ? valueAt(tile) : null, isFit = trialChoice("report") === "on" && value !== null && value !== undefined && countedJobs.length === 1 && !isComparing() && !isTheOnlyPlace(tile);
  element("selectionCard").classList.toggle("isReporting", isFit && reportFor === tile);
  box.hidden = !isFit; if (!isFit) return;
  const isOpen = reportFor === tile; element("reportForm").hidden = !isOpen; element("reportButton").setAttribute("aria-expanded", String(isOpen)); element("reportButton").textContent = isOpen ? "Back to the card" : "Is this time wrong?"; if (!isOpen) return;
  const job = countedJobs[0], isTo = job.direction === "to", stops = [stopToTell(job.tile), stopToTell(tile)]; if (isTo) stops.reverse();
  const hours = regionMap.hoursAt(keyOf(job), tile), inUse = []; if (hours) for (let hour = 0; hour < 24; hour++) if (shares[hour] > 0) inUse.push({ hour, minutes: hours[hour] >= settings.noConnectionMinutes ? NaN : hours[hour] });
  const known = inUse.filter((one) => one.minutes === one.minutes).sort((one, other) => one.minutes - other.minutes), best = known[0], worst = known.length === inUse.length ? known[known.length - 1] : null, during = ({ hour }) => hour + ":00 and " + (hour + 1) + ":00", verb = isTo ? "arrive" : "leave";
  element("reportHours").innerHTML = best ? "The map shows an average with walking and waiting. It is <b>" + minutesText(best.minutes) + "</b> if you " + verb + " between " + during(best) + (worst ? ", and <b>" + minutesText(worst.minutes) + "</b> between " + during(worst) : "") + "." : "In the hours that count the map finds no connection within 24 hours.";
  const words = element("reportWords").value.trim();
  element("reportText").textContent = ["Travel time in doubt", "From: " + stops[0], "To: " + stops[1], "Map says: " + minutesText(value) + " on average, " + KINDS_OF_DAY.find((kind) => kind.key === state.kindOfDay).label + (best ? "; quickest hour " + best.hour + ":00, " + minutesText(best.minutes) : ""), "Timetables: " + (regionsInUse ? regionsInUse.version : "?"), "Visitor says: " + (words || "\\u2026")].join("\\n");
}
// The ＋ beside a search result:''')
change("main.js", 'compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;', 'compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;\n  renderReport();')
new["style.css"] = (folder / "style.css").read_text(encoding="utf-8") + '''
/* Trial "report" */
#reportBox { margin-top: 8px; }
#reportButton { border: 0; background: none; padding: 4px 0; text-decoration: underline; color: inherit; opacity: 0.75; }
/* The form takes the place of the rest of the card; on a phone both together would reach under the panel. */
.isReporting #selectionValues, .isReporting #addPlaceButton, .isReporting #compareButton { display: none; }
#reportForm p { margin: 6px 0; }
#reportForm textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: 16px; }
#reportForm pre { white-space: pre-wrap; font: 12px/1.45 ui-monospace, monospace; padding: 6px 8px; border: 1px solid #0003; border-radius: 6px; margin: 6px 0; }
'''
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
print("changed: " + ", ".join(new))
