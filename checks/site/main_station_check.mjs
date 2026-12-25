// Asked for a large city, the page's own station list gives its main station, or the one with the most trains, first:   node checks/site/main_station_check.mjs <page folder with trainstations.json> [all]
// Without the address search. Not in the list: Pärnu and Jūrmala, which have no train station of their name.
// The right answers are written here by hand: [asked for, part of the right name (one of several, with |)]. "all": the answers that are right are shown too.
import { readFileSync } from "node:fs"; import path from "node:path"; import { searchStations } from "../../web/search.js"; import { settings } from "../../web/settings.js";
const [, , folder, showAll] = process.argv, read = (name) => JSON.parse(readFileSync(path.join(folder, name), "utf8"));
const CITIES = {
  germany: [["Berlin", "Hbf|Hauptbahnhof"], ["Hamburg", "Hbf|Hauptbahnhof"], ["München", "Hbf|Hauptbahnhof"], ["Köln", "Hbf|Hauptbahnhof"], ["Frankfurt", "Hbf|Hauptbahnhof"]],
  luxembourg: [["Luxembourg", "Luxembourg"], ["Esch-sur-Alzette", "Esch-sur-Alzette"], ["Differdange", "Differdange"], ["Dudelange", "Dudelange .(Ville|Centre|Usines)"], ["Ettelbruck", "Ettelbruck"]],
  netherlands: [["Amsterdam", "Centraal"], ["Rotterdam", "Centraal"], ["Den Haag", "Centraal|HS"], ["Utrecht", "Centraal"], ["Eindhoven", "Centraal"]],
  denmark: [["København", "København H|Hovedbaneg"], ["Aarhus", "Aarhus H"], ["Odense", "Odense"], ["Aalborg", "Aalborg"], ["Esbjerg", "Esbjerg"]],
  belgium: [["Bruxelles", "Midi|Central"], ["Antwerpen", "Centraal"], ["Gent", "Sint-Pieters"], ["Charleroi", "Central|Sud"], ["Liège", "Guillemins"]],
  czechia: [["Praha", "hl|Hlavní"], ["Brno", "hl|Hlavní"], ["Ostrava", "hl|Hlavní|Svinov"], ["Plzeň", "hl|Hlavní"], ["Liberec", "Liberec"]],
  slovakia: [["Bratislava", "hl|Hlavná"], ["Košice", "Košice"], ["Prešov", "Prešov"], ["Žilina", "Žilina"], ["Nitra", "Nitra"]],
  slovenia: [["Ljubljana", "Ljubljana"], ["Maribor", "Maribor"], ["Celje", "Celje"], ["Kranj", "Kranj"], ["Koper", "Koper"]],
  ireland: [["Dublin", "Connolly"], ["Cork", "Kent|Cork"], ["Limerick", "Colbert"], ["Galway", "Galway|Ceannt"], ["Waterford", "Waterford|Plunkett"]],
  finland: [["Helsinki", "Helsinki( rautatieasema| päärautatieasema|$)"], ["Espoo", "Espoo|Leppävaara"], ["Tampere", "Tampere"], ["Oulu", "Oulu"], ["Turku", "Turku( rautatieasema| päärautatieasema|$)"]],
  estonia: [["Tallinn", "Balti|Tallinn"], ["Tartu", "Tartu"], ["Narva", "Narva"], ["Viljandi", "Viljandi"]],
  latvia: [["Rīga", "Rīga|Pasaž"], ["Daugavpils", "Daugavpils"], ["Liepāja", "Liepāja"], ["Jelgava", "Jelgava"]],
  lithuania: [["Vilnius", "Vilni"], ["Kaunas", "Kaun"], ["Klaipėda", "Klaipėd"], ["Šiauliai", "Šiauli"], ["Panevėžys", "Panevėž"]],
  sweden: [["Stockholm", "Central|City"], ["Göteborg", "Central"], ["Malmö", "Central"], ["Uppsala", "Central"], ["Linköping", "Central|Linköping"]],
  norway: [["Oslo", "Oslo S|sentral"], ["Bergen", "Bergen stasjon"], ["Trondheim", "Trondheim"], ["Stavanger", "Stavanger"], ["Kristiansand", "Kristiansand"]],
  "south tyrol and trentino": [["Bolzano", "Bolzano|Bozen"], ["Trento", "Trento"], ["Merano", "Merano|Meran"], ["Rovereto", "Rovereto"], ["Bressanone", "Bressanone|Brixen"]],
  "great britain": [["London", "Waterloo|Victoria|Liverpool Street|King|Euston|Paddington|London Bridge|St Pancras"], ["Birmingham", "New Street"], ["Leeds", "Leeds"], ["Glasgow", "Central|Queen Street"], ["Manchester", "Piccadilly|Victoria"]],
  france: [["Paris", "Gare du Nord|Nord|Lyon|Saint|Est|Montparnasse|Châtelet"], ["Marseille", "Charles"], ["Lyon", "Part"], ["Toulouse", "Matabiau"], ["Nice", "Nice( |-)?Ville|Thiers"]],
  spain: [["Madrid", "Atocha|Chamart"], ["Barcelona", "Sants"], ["València", "Nord|Sorolla|Joaqu"], ["Sevilla", "Santa Justa"], ["Zaragoza", "Delicias"]],
  romania: [["București", "Nord"], ["Cluj-Napoca", "Cluj"], ["Iași", "Iași|Iaşi"], ["Timișoara", "Nord"], ["Constanța", "Constan"]],
  "towns of the same name": [["Halle", "Halle.*Hbf"], ["Freiburg", "Freiburg.*H(bf|auptbahnhof)"], ["Limburg", "Limburg"], ["Newcastle", "^Newcastle$"], ["Newport", "^Newport \\(S|^Newport$"], ["Münster", "^Münster H"], ["Valence", "Valence"], ["Santiago", "Santiago de Compostela"], ["Essen", "Essen H"]],
  "neighbours, as far as trains reach them": [["Warszawa", "Centralna"], ["Kraków", "Główny"], ["Wrocław", "Główny"], ["Poznań", "Główny"], ["Szczecin", "Główny"], ["Gdańsk", "Główny"], ["Zürich", "HB"], ["Bern", "Bern"], ["Basel", "SBB"], ["Genève", "Genève|Cornavin"], ["Lausanne", "Lausanne"], ["Wien", "Hbf|Hauptbahnhof"], ["Graz", "Hbf|Hauptbahnhof"], ["Linz", "Hbf|Hauptbahnhof|Linz/Donau"], ["Salzburg", "Hbf|Hauptbahnhof"], ["Innsbruck", "Hbf|Hauptbahnhof"], ["Budapest", "Keleti"], ["Milano", "Centrale"], ["Roma", "Termini"], ["Napoli", "Centrale"], ["Torino", "Porta Nuova"], ["Bologna", "Centrale"], ["Venezia", "Lucia|Mestre"], ["Verona", "Verona Porta Nuova"], ["Zagreb", "Glavni"], ["Beograd", "Centar"], ["Lisboa", "Oriente|Apol"], ["Porto", "Campanh|Bento"]],
};
const first = read("trainstations.json"), parts = [first, ...first.others.map(read)], names = parts.flatMap((part) => part.names.split("\n")), marks = Buffer.concat(parts.map((part) => Buffer.from(part.trains, "base64")));
const degrees = (field) => Int32Array.from(parts.flatMap((part) => part[field]), (value) => value * 1e3);
const stations = { count: names.length, latitudeE7: degrees("latitudes"), longitudeE7: degrees("longitudes"), trainStation: new Uint8Array(names.length).fill(1), trains: Uint8Array.from(marks), nameOf: (station) => names[station], simplifiedNames: null, canonical: null };
let failed = 0, count = 0, absent = 0;
for (const [country, cities] of Object.entries(CITIES)) for (const [asked, right] of cities) {
  const found = searchStations(stations, asked, () => true, true), isRight = found.length && new RegExp(right).test(found[0].label), exists = found.some((one) => new RegExp(right).test(one.label));
  if (!exists && country.startsWith("neighbours")) { absent++; continue; }
  count++; if (!isRight) failed++;
  if (!isRight || showAll) console.log((isRight ? "ok      " : "FAILED  ") + country + ", " + asked + ": " + found.slice(0, 4).map((one) => one.label).join(" | "));
}
// Every second name of a town (Bucharest, Straßburg) leads to the same first station as the name the town has at home.
const SECOND_NAMES = {bucharest: "București", bukarest: "București", kronstadt: "Brașov", hermannstadt: "Sibiu", klausenburg: "Cluj", temeswar: "Timișoara", seville: "Sevilla", saragossa: "Zaragoza", gerona: "Girona", orense: "Ourense", lerida: "Lleida", strassburg: "Strasbourg", mulhausen: "Mulhouse", nizza: "Nice", dunkirk: "Dunkerque", constance: "Konstanz", trient: "Trento", olmutz: "Olomouc", budweis: "Budějovice", pressburg: "Bratislava", anvers: "Antwerpen", gand: "Gent", luik: "Liège", malines: "Mechelen", alost: "Aalst", ostend: "Oostende", namen: "Namur", arnheim: "Arnhem", nimwegen: "Nijmegen", herzogenbusch: "Hertogenbosch", flushing: "Vlissingen", helsingfors: "Helsinki", tammerfors: "Tampere", uleaborg: "Oulu", esbo: "Espoo", bjorneborg: "Pori", vasa: "Vaasa", lahtis: "Lahti", villmanstrand: "Lappeenranta" };
const firstOf = (asked) => (searchStations(stations, asked, () => true, true)[0] || {}).label;
for (const [asked, own] of [...Object.entries({ ...settings.searchTownNames, ...SECOND_NAMES }), ["the hague", "Den Haag"], ["Åbo", "Turku"], ["Straßburg", "Strasbourg"]]) {
  const given = firstOf(asked), right = firstOf(own), isRight = given === right; if (!right) { absent++; continue; }
  count++; if (!isRight) failed++; if (!isRight || showAll) console.log((isRight ? "ok      " : "FAILED  ") + "second name, " + asked + ": " + given + (isRight ? "" : "; " + own + ": " + right));
}
console.log((failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED") + (absent ? ", " + absent + " towns without a station in the data" : "")); process.exitCode = failed ? 1 : 0;
