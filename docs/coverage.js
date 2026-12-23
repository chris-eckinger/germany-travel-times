// Where the timetables have known gaps, in at most one sentence per country, and where the Deutschlandticket counts at all.
// A country with gaps keeps its values. The page shows this only in the trial "everywhere" (settings.js) so far.
// Sources: countries/<country>.md and the notes in countries.json. A country without an entry has no gap we know of.
export const KNOWN_GAPS = {
  belgium: "Most high-speed trains between Brussels, Paris and London are missing.",
  cyprus: "Buses in the northern part and private airport shuttles are missing.",
  estonia: "Some small ferries are missing.",
  finland: "Some ships are missing, for example Eckerö Line between Helsinki and Tallinn and the ferry between Vaasa and Umeå.",
  france: "City buses are missing in many towns, among them Nîmes, Valence, Valenciennes, Belfort, Montbéliard, Douai, Arras and Compiègne; trips there can be quicker in reality.",
  germany: "Town buses are missing in some towns, for example Delmenhorst; trips there can be quicker in reality.",
  "great-britain": "Some town buses are missing, for example in Telford, Tamworth and Ipswich, and in some cities, for example Leeds, too many buses are shown from Monday to Thursday. Both are being repaired.",
  iceland: "Only the buses of Strætó, Reykjanesbær and Akureyri are in; ferries, flights and other coaches are missing.",
  ireland: "Trains within Northern Ireland are missing.",
  latvia: "City transport is missing in eight cities, Daugavpils and Liepāja among them.",
  lithuania: "Trains still follow the timetable from before 13 December 2026.",
  norway: "Ferries from Norway to Denmark, Germany and Sweden are missing.",
  slovakia: "Regional buses are missing, and city transport outside Bratislava and Prešov.",
  slovenia: "City buses of Ljubljana, Maribor and some other towns are missing; trips there can be quicker in reality.",
  "south-tyrol-trentino": "Frecciarossa and Italo trains and some trains in Trentino are missing.",
  spain: "Only part of Spain is in: Renfe's trains, and buses in Catalonia, the Basque Country, Navarre, Valencia and Mallorca; Iryo, Ouigo, national coaches, most city transport and the country buses elsewhere are missing, so trips there can be quicker in reality. The metro of Valencia is missing.",
  sweden: "Ferries from Sweden to Denmark and Germany are missing, except Ystad to Rønne.",
};
export const TICKET_COUNTRIES = ["czechia", "denmark", "germany", "luxembourg", "netherlands"];
// Countries that no train, bus or ferry of the timetables will ever join to the others.
export const ISLANDS_WITHOUT_WAY = ["iceland", "cyprus"];
