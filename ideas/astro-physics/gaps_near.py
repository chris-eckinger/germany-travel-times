"""Trial "gaps where they are": python3 -I gaps_near.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
Beside every survey of the sky lies a map of how deep was looked where. Here the card names missing town buses only in the towns concerned,
or when one of the visitor's places lies there. The countries' own sentences stay in the list "Countries"."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "gaps", label: "Missing town buses", options: [{ key: "off", label: "On every card of the country" }, { key: "near", label: "Only where they are missing" }], default: "off", look: "Tap a tile in Delmenhorst and one in Koblenz: is it clear what is missing where?" },'
# Only towns that the page or the notes of the country name already. Middle (degrees) and radius (km) are by hand.
towns = '''// Trial "gaps where they are": the towns whose buses are missing, [name, latitude, longitude, km around the middle]. In the countries named here
// the card speaks only of these towns; the sentences of the other countries are about more than towns and stay on every card.
export const TOWNS_WITHOUT_BUSES = {
  germany: [["Delmenhorst", 53.050, 8.632, 5]],
  france: [["Nîmes", 43.837, 4.360, 7], ["Valence", 44.933, 4.892, 7], ["Valenciennes", 50.358, 3.523, 9], ["Belfort", 47.638, 6.863, 6], ["Montbéliard", 47.510, 6.798, 7], ["Douai", 50.370, 3.080, 7], ["Arras", 50.291, 2.777, 6], ["Compiègne", 49.418, 2.826, 6]],
  "great-britain": [["Telford", 52.678, -2.445, 7], ["Tamworth", 52.634, -1.695, 5], ["Ipswich", 52.059, 1.155, 6]],
  latvia: [["Daugavpils", 55.875, 26.536, 7], ["Liepāja", 56.505, 21.011, 7], ["Rēzekne", 56.510, 27.340, 5], ["Jelgava", 56.649, 23.713, 6], ["Jūrmala", 56.968, 23.770, 10], ["Jēkabpils", 56.499, 25.857, 5], ["Valmiera", 57.541, 25.428, 5], ["Ventspils", 57.394, 21.565, 6]],
  slovenia: [["Ljubljana", 46.056, 14.506, 8], ["Maribor", 46.557, 15.646, 6], ["Celje", 46.236, 15.268, 5], ["Kranj", 46.239, 14.356, 5], ["Murska Sobota", 46.662, 16.166, 4], ["Ptuj", 46.420, 15.870, 4], ["Koper", 45.548, 13.730, 5], ["Novo mesto", 45.803, 15.169, 5], ["Velenje", 46.359, 15.111, 4], ["Postojna", 45.774, 14.215, 4], ["Sevnica", 46.009, 15.304, 4]],
};
// The town of this list around a point (degrees), or "".
export function townWithoutBuses(country, latitude, longitude) {
  for (const [name, north, east, reach] of TOWNS_WITHOUT_BUSES[country] || []) if (Math.hypot((latitude - north) * 111.2, (longitude - east) * 111.2 * Math.cos(north * Math.PI / 180)) <= reach) return name;
  return "";
}
'''
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("coverage.js", [("export const TICKET_COUNTRIES =", towns + "export const TICKET_COUNTRIES =")]),
 changed("main.js", [
  ('import { KNOWN_GAPS, TICKET_COUNTRIES }', 'import { KNOWN_GAPS, TOWNS_WITHOUT_BUSES, townWithoutBuses, TICKET_COUNTRIES }'),
  ("const gapLineOf = (tile) => { const key = keyOfTile(tile); return", '''// Trial "gaps where they are": the town of this tile, and those of the places that count.
function townGapLineOf(tile) {
  const townOf = (one) => { const [north, east] = tiles.point(one); return townWithoutBuses(keyOfTile(one), north / 1e7, east / 1e7); };
  const names = [...new Set([townOf(tile), ...countedJobs.map((job) => townOf(job.tile))].filter(Boolean))];
  if (!names.length) return "";
  return "<b>The town buses of " + names.map(escapeText).join(" and ") + " are missing on this map.</b> Real trips can be quicker.";
}
const gapLineOf = (tile) => { const key = keyOfTile(tile); if (trialChoice("gaps") === "near") { const own = townGapLineOf(tile); if (own || TOWNS_WITHOUT_BUSES[key]) return own; } return''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
