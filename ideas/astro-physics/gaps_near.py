"""Trial "gaps where they are": python3 -I gaps_near.py <folder with main.js>. Fits web/ and docs/trial of 099ef3f8 and docs/page of 29edef6, alone or after the other trials, before blink.py.
Beside every survey of the sky lies a map of how deep was looked where. Here the card names missing town buses only in the towns concerned,
or when one of the visitor's places lies there. The countries' own sentences stay in the list "Countries".
Below 1 km from the town's station it says nothing: there the times are right without town buses (measured by hiding them,
"How wrong is a map with a gap?" in ideas/genetics-search.md: 0 minutes below 1 km, 1 to 3 at 1 to 2 km, 5 to 10 beyond).
With --new-timetables behind the folder the towns are left out whose buses come with the next timetables (IN_NEW_TIMETABLES)."""
import sys, os, re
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
// the card speaks only of these towns; the sentences of the other countries are about more than towns and stay on every card. The last two numbers:
// the railway station with the most trains (from our own timetables). Where there is none, there is no station to walk to and the sentence stands everywhere.
export const TOWNS_WITHOUT_BUSES = {
  germany: [["Delmenhorst", 53.050, 8.632, 5, 53.053, 8.63]],
  france: [["Nîmes", 43.837, 4.360, 7, 43.832, 4.366], ["Valence", 44.933, 4.892, 7, 44.928, 4.893], ["Valenciennes", 50.358, 3.523, 9, 50.363, 3.517], ["Belfort", 47.638, 6.863, 6, 47.633, 6.854], ["Montbéliard", 47.510, 6.798, 7, 47.511, 6.801], ["Douai", 50.370, 3.080, 7, 50.372, 3.09], ["Arras", 50.291, 2.777, 6, 50.287, 2.781], ["Compiègne", 49.418, 2.826, 6, 49.422, 2.824]],
  "great-britain": [["Telford", 52.678, -2.445, 7, 52.681, -2.441], ["Tamworth", 52.634, -1.695, 5, 52.637, -1.686], ["Ipswich", 52.059, 1.155, 6, 52.051, 1.144]],
  latvia: [["Daugavpils", 55.875, 26.536, 7, 55.875, 26.528], ["Liepāja", 56.505, 21.011, 7, 56.524, 21.017], ["Rēzekne", 56.510, 27.340, 5, 56.52, 27.345], ["Jelgava", 56.649, 23.713, 6, 56.641, 23.734], ["Jūrmala", 56.968, 23.770, 10, 56.971, 23.796], ["Jēkabpils", 56.499, 25.857, 5, 56.52, 25.86], ["Valmiera", 57.541, 25.428, 5, 57.522, 25.441], ["Ventspils", 57.394, 21.565, 6]],
  slovenia: [["Ljubljana", 46.056, 14.506, 8, 46.059, 14.513], ["Maribor", 46.557, 15.646, 6, 46.562, 15.658], ["Celje", 46.236, 15.268, 5, 46.228, 15.268], ["Kranj", 46.239, 14.356, 5, 46.239, 14.348], ["Murska Sobota", 46.662, 16.166, 4, 46.659, 16.172], ["Ptuj", 46.420, 15.870, 4, 46.422, 15.879], ["Koper", 45.548, 13.730, 5, 45.539, 13.739], ["Novo mesto", 45.803, 15.169, 5, 45.804, 15.162], ["Velenje", 46.359, 15.111, 4, 46.368, 15.081], ["Postojna", 45.774, 14.215, 4, 45.773, 14.222], ["Sevnica", 46.009, 15.304, 4, 46.01, 15.301]],
};
// Hints: towns where lines drawn on the open map have no trip of ours; none is confirmed at the company, so the card only says "may". From the search
// for missing lines (trials/lines-on-the-open-map/towns-for-the-card.txt, branch claude/ideas-genetics-search). Map data (c) OpenStreetMap contributors, ODbL.
export const TOWNS_PERHAPS_WITHOUT_BUSES = {
  germany: [["Nordhausen", 51.505, 10.793, 6, 51.493, 10.789], ["Edewecht", 53.128, 7.986, 7], ["Meppen", 52.695, 7.291, 9, 52.696, 7.298], ["Papenburg", 53.077, 7.411, 9, 53.09, 7.387], ["Anklam", 53.856, 13.688, 10, 53.856, 13.702], ["Nienburg/Weser", 52.639, 9.206, 5, 52.645, 9.218], ["Sömmerda", 51.162, 11.117, 10, 51.165, 11.128], ["Füssen", 47.568, 10.699, 8], ["Kölleda", 51.188, 11.244, 8, 51.18, 11.249], ["Sögel", 52.842, 7.52, 10], ["Haren (Ems)", 52.791, 7.24, 8, 52.785, 7.301], ["Herzberg am Harz", 51.657, 10.343, 3, 51.644, 10.33]],
  france: [["Châtellerault", 46.818, 0.546, 5, 46.819, 0.549], ["Saumur", 47.26, -0.079, 9, 47.269, -0.071], ["Senlis", 49.207, 2.585, 3], ["Lillebonne", 49.519, 0.534, 10], ["Châteaubriant", 47.719, -1.376, 3, 47.718, -1.372], ["Hazebrouck", 50.723, 2.536, 10, 50.725, 2.541], ["Martigues", 43.406, 5.055, 4, 43.393, 5.026], ["Fourmies", 50.017, 4.046, 10, 50.015, 4.054], ["Nyons", 44.361, 5.141, 3], ["Saint-Gervais-les-Bains", 45.893, 6.711, 4, 45.906, 6.701], ["Wormhout", 50.883, 2.469, 10], ["Lodève", 43.731, 3.319, 6], ["Le Mée-sur-Seine", 48.538, 2.634, 3, 48.54, 2.625], ["Gisors", 49.279, 1.778, 9, 49.285, 1.785], ["Pontarlier", 46.904, 6.355, 3, 46.901, 6.353], ["Templeuve-en-Pévèle", 50.533, 3.174, 6, 50.529, 3.176], ["Dinard", 48.632, -2.058, 3], ["Sisteron", 44.196, 5.944, 10, 44.19, 5.947], ["Saint-Sauveur", 46.706, -2.332, 3], ["Orchies", 50.474, 3.243, 8, 50.477, 3.249], ["Saint-Amand-les-Eaux", 50.449, 3.428, 7, 50.443, 3.419], ["Saint-Flour", 45.033, 3.093, 3, 45.035, 3.106], ["Clermont", 49.378, 2.414, 7, 49.385, 2.418], ["Gien", 47.692, 2.631, 3, 47.699, 2.636]],
  finland: [["Vammala", 61.345, 22.906, 3, 61.35, 22.888]],
};
// The town of a list around a point (degrees), from 1 km from its station on: { name, far: over 2 km from the station }, or null.
const kilometres = (north, east, latitude, longitude) => Math.hypot((latitude - north) * 111.2, (longitude - east) * 111.2 * Math.cos(north * Math.PI / 180));
export function townWithoutBuses(country, latitude, longitude, list = TOWNS_WITHOUT_BUSES) {
  for (const [name, north, east, reach, stationNorth, stationEast] of list[country] || []) {
    if (kilometres(north, east, latitude, longitude) > reach) continue;
    const walk = stationNorth === undefined ? Infinity : kilometres(stationNorth, stationEast, latitude, longitude);
    if (walk >= 1) return { name, far: walk >= 2 };
  }
  return null;
}
'''
IN_NEW_TIMETABLES = ["Nîmes", "Valence", "Valenciennes", "Belfort", "Montbéliard", "Douai", "Arras", "Compiègne", "Telford", "Tamworth", "Ipswich"]
if "--new-timetables" in sys.argv[2:]:
    for name in IN_NEW_TIMETABLES:
        towns, count = re.subn(r'\["' + name + r'", [^\]]*\](, )?', "", towns)
        if count != 1: sys.exit(f"{name}: found {count} times instead of once")
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("coverage.js", [("export const TICKET_COUNTRIES =", towns + "export const TICKET_COUNTRIES =")]),
 changed("main.js", [
  ('import { KNOWN_GAPS, TICKET_COUNTRIES }', 'import { KNOWN_GAPS, TOWNS_WITHOUT_BUSES, TOWNS_PERHAPS_WITHOUT_BUSES, townWithoutBuses, TICKET_COUNTRIES }'),
  ("const gapLineOf = (tile) => { const key = keyOfTile(tile); return KNOWN_GAPS[key]", '''// Trial "gaps where they are": the town of this tile, and those of the places that count.
function townGapLineOf(tile) {
  const townOf = (one, list) => { const [north, east] = tiles.point(one); return townWithoutBuses(keyOfTile(one), north / 1e7, east / 1e7, list); };
  const ends = [tile, ...countedJobs.map((job) => job.tile)], townsOf = (list) => ends.map((one) => townOf(one, list)).filter(Boolean), names = (towns) => [...new Set(towns.map(({ name }) => name))];
  const missing = townsOf(TOWNS_WITHOUT_BUSES), sure = names(missing), perhaps = names(townsOf(TOWNS_PERHAPS_WITHOUT_BUSES)).filter((name) => !sure.includes(name)), said = (list) => list.map(escapeText).join(" and ");
  const here = townOf(tile, TOWNS_WITHOUT_BUSES), isOnlyHere = sure.length === 1 && here && here.name === sure[0], parts = [];
  if (sure.length) parts.push("<b>" + (isOnlyHere ? "Town buses are missing here:" : "The town buses of " + said(sure) + " are missing on this map:") + "</b> real trips are often " + (missing.some(({ far }) => far) ? "5 to 10" : "a few") + " minutes quicker.");
  if (perhaps.length) parts.push("Some bus lines around " + said(perhaps) + " may be missing on this map. Real trips can be quicker.");
  return parts.join(" ");
}
const gapLineOf = (tile) => { const key = keyOfTile(tile); const own = trialChoice("gaps") === "near" ? townGapLineOf(tile) : ""; if (trialChoice("gaps") === "near" && TOWNS_WITHOUT_BUSES[key]) return own; return (own && KNOWN_GAPS[key] ? own + "<br>" : own) + (KNOWN_GAPS[key]'''),
  ('escapeText(nameWithCapital(key) + ": " + KNOWN_GAPS[key]) + "</span>" : ""; };', 'escapeText(nameWithCapital(key) + ": " + KNOWN_GAPS[key]) + "</span>" : ""); };')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
