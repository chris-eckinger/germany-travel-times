// Where the timetables have known gaps, in at most one sentence per country, and where the Deutschlandticket counts at all.
// A country with gaps keeps its values. The page shows this only in the trial "everywhere" (settings.js) so far.
// Sources: countries/<country>.md and the notes in countries.json. A country without an entry has no gap we know of.
export const KNOWN_GAPS = {
  belgium: "Most high-speed trains between Brussels, Paris and London are missing.",
  cyprus: "Buses in the northern part and private airport shuttles are missing.",
  estonia: "Some small ferries are missing.",
  france: "City buses are missing in many towns, among them Nîmes, Valence, Valenciennes, Belfort, Montbéliard, Douai, Arras and Compiègne; trips there can be quicker in reality.",
  iceland: "Only the buses of Strætó, Reykjanesbær and Akureyri are in; ferries, flights and other coaches are missing.",
  ireland: "Trains within Northern Ireland are missing.",
  latvia: "City transport is missing in eight cities, Daugavpils and Liepāja among them.",
  slovakia: "Regional buses are missing, and city transport outside Bratislava and Prešov.",
  spain: "Only part of Spain is in: Renfe's trains, and buses in Catalonia, the Basque Country, Navarre, Valencia and Mallorca; Iryo, Ouigo, national coaches, most city transport and the country buses elsewhere are missing, so trips there can be quicker in reality.",
};
export const TICKET_COUNTRIES = ["czechia", "denmark", "germany", "luxembourg", "netherlands"];
// Countries that no train, bus or ferry of the timetables will ever join to the others.
export const ISLANDS_WITHOUT_WAY = ["iceland", "cyprus"];
