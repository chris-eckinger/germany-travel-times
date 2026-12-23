# Italy: timetable, licences and gaps (December 2026)

**State:** the timetable, stations, change times and service days are built twice, from all sources and from the cleared ones. Walking times are calculated for the complete version only. Nothing made from the timetables is in the repository: only scripts, settings and these notes.

Build: `./build_country_of_many_files.sh italy <complete|cleared>`. Sources, with address, publisher, licence and `cleared`: `italy-sources.json`, in order of precedence.

## All sources and the cleared ones

| Trips | Thu 7 Jan | Fri 8 Jan | Sat | Sun |
|---|---|---|---|---|
| all 128 sources | 318,841 | 319,825 | 269,451 | 132,369 |
| 23 cleared sources | 165,729 (52 %) | 165,998 (52 %) | 138,953 (52 %) | 79,770 (60 %) |

- Trains on Thursday: 11,208 in all sources, 3,071 cleared (27 %): Trenord around Milan, South Tyrol, Trento and one line in Genoa.
- Residents with a stop within 800 m: 77 % and 36 %. With a railway station in use within 3 km: 56 % and 15 %.
- **The cleared sources alone make no map of Italy.** They hold good city networks (Rome, Milan, Genoa, Bologna, Palermo, Messina, Cagliari) and regional buses (Piedmont, Tuscany, Calabria, Sicily, South Tyrol, Trento), but no Trenitalia and no Italo, so hardly any way from one to the other.

## Licences

- **Cleared:** CC BY 4.0, CC BY 3.0 IT or CC0, stated by the publisher.
- **National access point (cciss.it/nap), 87 sources, not cleared.** Every Italian file there carries “No licence – No contract”. The EU EIP metadata catalogue (version 2.0, 2019, 2.2.7.1) defines the field: “Describes the condition of use: whether a free and unrestricted use is possible, a contract has to be concluded or a license has to be agreed on”, and says this value “is preselect, for this mandatory element”. So it means free use, but nobody has to have chosen it. The access point publishes no terms of its own that could be found.
- **18 sources without a stated licence:** not cleared.
- **Trenitalia:** the complete national file is on the access point only (asset 1080596). Under CC BY 4.0 there are regional extracts, all out of date: Region of Liguria (to 12 Dec 2026), Region of Tuscany (to 12 Dec 2026), Region of Apulia (a table of trains with first and last station only). If the regions renew them, these trains are cleared.
- **Left out altogether:** files of BusOne (non-commercial terms; it asks automated clients for a contact, none was sent, and it is not used), the European FlixBus file (ODbL). Turin's city file is non-commercial: only in the complete version.
- Some publishers' servers reset the connection; there the open copy of Transitous was used, where the publisher's licence allows passing on.

## Dates

Trains 7, 8, 2 and 3 January 2027, buses 7, 8, 9 and 10 January. If an operator's file does not cover a date, or has clearly fewer trips than on its best day, the next one is taken: a week later, then 17 to 20 December 2026, for SITA Sud in Campania 22 to 26 December. December stands in, for some or all operators, in about 50 sources, among them Milan (ATM), Naples, Palermo, Messina, Piedmont and a part of Rome.

`check_closures.py` against the Trenitalia file: 3.3 % of the train calls missing on Thursday, 3.6 % on Friday, 3.5 % on Saturday, 5.7 % on Sunday. No January date is clearly better. Missing: Naples Campi Flegrei to Pozzuoli, part of the line Genoa to La Spezia, and Roma Pigneto, which opens on 12 January.

## Stations and change times

- Trenitalia names no platforms. `prep/count_platforms.py` counts them from OpenStreetMap into `platform_counts` in `countries.json`; only the size of a station depends on it. Largest: Roma Termini, Milano Centrale, Napoli Centrale, Firenze S.M. Novella, Roma Tiburtina. Another 29 are large.
- Lines S1 to S50 are suburban trains of Milan and Ticino, so Italy is in `SUBURBAN_COUNTRIES`. Turin's and Bologna's lines are called SFM and count as trains.
- Change times of 0 seconds (Parma, Trento) are left out.
- Stations of different railways within 200 m are one station.

## Walking times (complete version)

- 387,410 coarse and 1,094,002 fine tiles; 1,797 coarse tiles left out as water; 172,160 stations, 168 of them more than the allowed distance from any path. The long part takes about 27 minutes on 4 cores.
- Tiles and footpaths are 36 MB, the border strip 80 MB, service days, stations and trip facts about 20 MB. The merged timetable is 142 MB; `prep/pack_timetable.py` makes it 86 MB.
- Checked: 40 random tiles calculated again independently, 223 entries, no difference. `check_tables.py` finds nothing but “centre of tile” for fine tiles: it expects coarse ones only; a separate comparison of centres in both sizes found no wrong one.
- Ports for ferries abroad in the border strip are entered by hand in `italy-sources.json` (`ports`).

## Gaps

- **No valid file:** city and regional buses in Umbria, Marche, Basilicata (except FAL), Vicenza, Belluno, Como, most of Lazio outside Rome (Cotral buses: the file holds one day of 2025), the Udine–Cividale railway, the railways of Ferrovie del Sud Est in Apulia.
- **Ferries:** none across the Strait of Messina, to the Aeolian Islands, from the mainland to Sardinia and Sicily, or abroad; none on Lakes Garda, Como and Maggiore.
- **No trains to Slovenia** in any file. Trains to France, Switzerland, Austria and Germany are complete with their stops abroad.
- **Bari city buses** have almost no Sunday service in their file (31 trips).
- The Trenitalia file puts one stop, “Casalnuovo(new)”, 45 km out at sea; the stop is left out, its trains stay.
- 58 bus trips with a ride of more than 5 hours between two stops are left out: a wrong time in the source.

## Repairs

- In some NeTEx files the days of service begin one day late (Friuli); in Italo's file the stops are not in order. `prep/netex_to_gtfs.py` handles both.
- A trip found in two sources is taken once, from the earlier source. Alilauro's file repeats each boat about 200 times.
- Ids are cleaned: the CSV reader took “#” in Rome's trip ids for a comment and lost most of its buses.

## Not checked

- Bus times against the operators' own timetables. For trains, only the fastest times on eight routes were looked at (Rome to Milan 2 h 59, Naples to Rome 1 h 08).
- The joins to the neighbouring countries and the map on the website.

## Homes on the shore (23 December 2026, from OpenStreetMap and Kontur only)

The tiles were made again with the rule for tiles whose centre lies in the sea: 3,257 coarse tiles more, about 497,000 residents (Sorrento, Salerno, Trani, Taranto, Naples, Genoa …), none lost; 392,464 coarse and 1,105,769 fine tiles. The walking tables still have to be calculated with them.

## What can be used today

The cleared sources are not enough for a map of the whole country: Trenitalia's trains and most of the north-east and south are missing. South Tyrol (STA, CC0) and Trentino (Trentino trasporti, CC BY 4.0) are the areas where the cleared files hold local buses and trains. Whether they become an entry of their own is open.
