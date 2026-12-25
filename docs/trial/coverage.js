// Where the timetables have known gaps, in at most one sentence per country, and where the Deutschlandticket counts at all.
// A country with gaps keeps its values. The page shows this only in the trial "everywhere" (settings.js) so far.
// Sources: countries/<country>.md and the notes in countries.json. A country without an entry has no gap we know of.
export const KNOWN_GAPS = {
  belgium: "Most high-speed trains between Brussels, Paris and London are missing.",
  cyprus: "Buses in the northern part and private airport shuttles are missing.",
  estonia: "Some small ferries are missing.",
  finland: "Some ships are missing, for example Eckerö Line between Helsinki and Tallinn and the ferry between Vaasa and Umeå.",
  france: "City buses are missing in many towns, among them Nîmes, Valence, Valenciennes, Belfort, Montbéliard, Douai, Arras and Compiègne; trips there can be quicker in reality.",
  germany: "Buses are missing in some areas, for example the Emsland, around Osterode am Harz and in Delmenhorst; trips there can be quicker in reality.",
  "great-britain": "Some town buses are missing, for example in Telford, Tamworth and Ipswich, and in some cities, for example Leeds, too many buses are shown from Monday to Thursday. Both are being repaired.",
  iceland: "Only the buses of Strætó, Reykjanesbær and Akureyri are in; ferries, flights and other coaches are missing.",
  ireland: "Trains within Northern Ireland are missing.",
  latvia: "City transport is missing in eight cities, Daugavpils and Liepāja among them.",
  lithuania: "Trains still follow the timetable from before 13 December 2026.",
  norway: "Ferries from Norway to Denmark, Germany and Sweden are missing.",
  romania: "Only the trains are in: city transport and country buses are missing, so trips there can be quicker in reality.",
  slovakia: "Regional buses are missing, and city transport outside Bratislava and Prešov.",
  slovenia: "City buses of Ljubljana, Maribor and some other towns are missing; trips there can be quicker in reality.",
  "south-tyrol-trentino": "Frecciarossa and Italo trains and some trains in Trentino are missing.",
  spain: "Only part of Spain is in: Renfe's trains, and buses in Catalonia, the Basque Country, Navarre, Valencia and Mallorca; Iryo, Ouigo, national coaches, most city transport and the country buses elsewhere are missing, so trips there can be quicker in reality. The metro of Valencia is missing.",
  sweden: "Ferries from Sweden to Denmark and Germany are missing, except Ystad to Rønne.",
};
// The towns whose buses are missing, [name, latitude, longitude, km around the middle]. In the countries named here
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
  germany: [["Nordhausen", 51.505, 10.793, 6, 51.493, 10.789], ["Edewecht", 53.128, 7.986, 7], ["Meppen", 52.695, 7.291, 9, 52.696, 7.298], ["Papenburg", 53.077, 7.411, 9, 53.09, 7.387], ["Anklam", 53.856, 13.688, 10, 53.856, 13.702], ["Nienburg/Weser", 52.639, 9.206, 5, 52.645, 9.218], ["Sömmerda", 51.162, 11.117, 10, 51.165, 11.128], ["Füssen", 47.568, 10.699, 8], ["Kölleda", 51.188, 11.244, 8, 51.18, 11.249], ["Sögel", 52.842, 7.52, 10], ["Haren (Ems)", 52.791, 7.24, 8, 52.785, 7.301], ["Herzberg am Harz", 51.657, 10.343, 3, 51.644, 10.33], ["Osterode am Harz", 51.73, 10.16, 7]],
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
export const TICKET_COUNTRIES = ["czechia", "denmark", "germany", "luxembourg", "netherlands"];
// Countries that no train, bus or ferry of the timetables will ever join to the others.
export const ISLANDS_WITHOUT_WAY = ["iceland", "cyprus"];

// Neighbours by land that are not on the map: [key it would get, name, the countries of the map beside it]. One that is added drops out by itself.
// Left out are those hardly anybody rides through (Russia, Belarus) and the smallest ones.
const NEIGHBOURS = [["austria", "Austria", ["germany", "czechia", "slovakia", "slovenia", "south-tyrol-trentino"]], ["bulgaria", "Bulgaria", ["romania"]], ["croatia", "Croatia", ["slovenia"]], ["hungary", "Hungary", ["slovakia", "slovenia", "romania"]],
  ["italy", "most of Italy", ["france", "slovenia", "south-tyrol-trentino"]], ["moldova", "Moldova", ["romania"]], ["poland", "Poland", ["germany", "czechia", "slovakia", "lithuania"]], ["portugal", "Portugal", ["spain"]],
  ["serbia", "Serbia", ["romania"]], ["switzerland", "Switzerland", ["germany", "france", "south-tyrol-trentino"]], ["ukraine", "Ukraine", ["slovakia", "romania"]]];
export function missingNeighbours(countryIndex) {
  const isOnMap = (key) => key === "germany" || Boolean(countryIndex && countryIndex.countries[key]);
  return NEIGHBOURS.filter(([key, , beside]) => !isOnMap(key) && beside.some(isOnMap)).map(([, name]) => name);
}
