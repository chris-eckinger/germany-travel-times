# France

Mainland France and Corsica, standing alone. The joining to the neighbours is not done. Built with `build_france.sh`; settings in `france-sources.json`, prepared files in `country-data/france/`.

Values stay everywhere: where a bus is missing, a time is an upper limit.

## Three versions out of one switch

`VERSION=open|odbl|full ./build_france.sh` decides which timetables may go in (`versions` in `france-sources.json`). Every trip id starts with the number of its file, so the source of each trip stays visible.

| Version | Timetables | Mon–Thu | Fri | Sat | Sun | Share (Mon–Thu) |
|---|---|---|---|---|---|---|
| open | Licence Ouverte only | 163,974 | 166,524 | 112,758 | 45,179 | 39% |
| odbl | and ODbL | 275,721 | 279,157 | 181,135 | 72,505 | 66% |
| full | and Paris (Licence Mobilités) and files without a stated licence | 419,494 | 423,868 | 274,586 | 134,580 | 100% |

**Only "open" is in `country-data/france/`.** It is a test package, not a map of France: it has no SNCF file, so long-distance trains and the regional trains of most regions are missing. The packing script refuses the other two until the owner has decided.

## Gaps

Departures within 6 km of the city centre, Monday to Thursday, all trains, trams and buses:

- **Complete in both versions:** Marseille, Nice, Nantes, Strasbourg, Bordeaux, Lille, Toulon, Dijon, Clermont-Ferrand, Tours, Orléans, Amiens, Metz, Reims, Mulhouse, Rouen, Caen, Brest, Besançon, Pau, Avignon, Perpignan (without the SNCF trains in "open").
- **Only in the full version:** Paris (722,000 departures), Toulouse, Rennes, Montpellier, Grenoble, Angers, Limoges, Poitiers.
- **Missing in the full version too, only trains and coaches there:** Lyon (needs an account), Nîmes, Valence, Arras, Belfort, Valenciennes, Douai, Montbéliard, Antibes, Le Puy, Compiègne, Morlaix, Saumur, Montluçon, Orange. **Corsica** has nothing in Ajaccio and Bastia, and no Corsican trains.
- The cause is mostly the server static.data.gouv.fr, which reset every connection on 22 December (about 200 files, list below; many of them are contained in the regional files). `prep/france_download.py` asks only for what is missing; run it again on another day, then the steps from "timetable" on.

## Days

Buses, trams, metros: Thursday 7, Friday 8, Saturday 9 and Sunday 10 January 2027. Trains of the SNCF file: 7, 8, **2 and 3** January, the dates of the neighbours, so that trains across the border exist on both sides.

- Why not 2 and 3 January for everything: they are the last weekend of the Christmas holidays (school starts again on 4 January [own knowledge, the official calendar was not opened]), and many city files change their edition at New Year.
- Trains on 2 and 3 January are normal: none of the 143 and 110 large SNCF stations has less than 70% of its usual trains (compared with 9/10, 16/17 and 23/24 January).
- Paris stays on 9 January: on 2 January the RER D has 55% of its trains. Its Sunday is 17 January: on 10 January parts of metro line 13 are closed for part of the day.
- A file without trips in that week, usually because it ends at New Year, gives the same weekday of December instead (17, 18, 12 and 13 December first). The list of sources names those dates.
- No large station is below 70% on the chosen dates, except Parc des Expositions (RER B) at the weekend, where 291 trains are the exception. Works that last all January do not show in such a comparison.
- Le Mans has 2,553 trips on Thursday 7 January and 4,437 on Friday. This is what the file says; kept.
- In the joined timetable all trips of a kind of day stand on 7, 8, 9 and 10 January, whatever date they came from.

## Stations and change times

- No French file names platforms. Every stop a file has is kept with its `parent_station`; for the size of the train stations the platform numbers of OpenStreetMap are counted (`walking/france_platforms.py`, table `platform_counts`). So the size of the large stations rests on the map: Strasbourg 14 and Lille Flandres 17 are "largest"; Lyon Part-Dieu (12), Marseille (16), Bordeaux (15), Montparnasse (24) and 25 others "large", because they have fewer than 500 trains a day.
- The RER lines A to E count as S-Bahn (`prep/change_scheme.py`), Transilien as trains. There is no line called S plus a number.
- Own values: the Paris region gives a time for every way between two platforms (about 2 to 15 minutes); each station gets the middle one, for example Gare Saint-Lazare 8.4 minutes. Elsewhere values under five minutes at a train station come from bus operators and are not used there. Nantes gives 10 minutes.
- One station can stand in two files under two names ("Strasbourg", "Gare de Strasbourg"); if so, both stay, with a walk between them. In Paris the halls of the main-line stations are stations of their own in the SNCF file.
- Stops without a usable position, left out of their trips: 12 in Grand Est (MOVIA, around Toul), "La Grand Vigne" (Ardèche) and "Raspail" (Saint-Étienne, position far off). No foreign stop is affected.

## Sources

The [national access point](https://transport.data.gouv.fr/) lists about 560 GTFS files, address by address (`https://transport.data.gouv.fr/api/datasets`). `prep/france_download.py` takes them from the publishers' own addresses, one connection per site with a pause. Some addresses hold the publisher's public access key, so only the catalogue pages are named here.

Which of them say the same was measured, not guessed: for every operator in every file, a sample of its trips was looked for in all other files (`prep/france_overlap.py`). The regional files repeat most city files minute for minute. So the order is: SNCF, Paris region, the regional files (Grand Est, Nouvelle-Aquitaine, Aix-Marseille, Brittany, Pays de la Loire, Auvergne-Rhône-Alpes, Normandy, Centre-Val de Loire, Occitanie), then what only single files have. A trip already given by a file further up is dropped. `prep/france_merge.py` explains the rules.

Left out on purpose: FlixBus (done once for all countries), car-pool lines (M'Covoit, Grand Reims Covoit'), files with lines for pupils only (whether everyone may ride is not said), demand services without a timetable, overseas areas, copies made by third parties.

### Licences

Read on 22 December 2026.

| Licence | What it asks for |
|---|---|
| Licence Ouverte 2.0 | name the publisher and the date of the last update (both in the list below) |
| ODbL 1.0, with the [special conditions of the national access point](https://doc.transport.data.gouv.fr/le-point-d-acces-national/cadre-juridique/conditions-dutilisation-des-donnees/licence-odbl) | name all publishers and the licence; share changes of the same kind (corrections, missing lines of the same network) at the national access point. Joining networks and calculating routes is not such a change. A page with the list of publishers and links is accepted as the credit. |
| [Licence Mobilités](https://data.grandlyon.com/portail/fr/assets/licences/Licence_mobilites_V_02_2021_EN.pdf) (Paris region; Lyon too) | see below |

**The published version.** For all 97 data sets in it the official page at the national access point was read (`prep/france_licences.py`): 95 state Licence Ouverte 2.0, two (Bordeaux Métropole 83024 and Royan 79499) version 1.0, which is as open and asks for the same credit. No publisher's text there says otherwise. Grand Est confirms it on [its own page](https://www.fluo.grandest.fr/reutiliser-fluo): "Les données d'offres théoriques des réseaux de transport public sont diffusées sous Licence Ouverte 2.0". The pages at data.gouv.fr could not be opened (connection reset). The Grand Est and Normandy files hold SNCF regional trains too: the regions publish these under Licence Ouverte, SNCF publishes its own file under ODbL.

**Licence Mobilités**, from the English text of February 2021:

- Derived data, 5.5 b: "the Extraction or Re-use of all or a Substantial Part of the Content in a new database constitutes a Derived Database".
- Sharing, 5.6 d: the sharing clause "concerns information of the same nature, of the same granularity, of the same temporal conditions and of the same geographical scope". Only then must the result be published at the national access point, in the original format.
- Copy, 5.8: whoever uses a derived database in public must give people the whole of it, or a file with "the method used to make such changes" (the scripts here).
- Fresh data, 5.7: "Re-use is based on an up-to-date exploitation of the database"; "the Licensee shall refresh its data as much as possible". It gives no exception for a map of sample days. A dated map that says its dates does not mislead about the "update date", but the duty to refresh is there. Our reading: load Paris again with every timetable round and show the dates.
- Purpose, 5.2: use must fit the public mobility strategy, first of all more public transport. A transit map does. In case of a dispute there is a written notice and at least three working days to put it right.
- Other licences, 5.5 a and e: only the licence itself, a later version, or one that a named body has declared compatible. No such declaration for ODbL was found. 5.6 a allows an *aggregation* of databases in which each keeps its own licence, so Paris as a file of its own beside the rest is safer than one joined file.
- End, 11.1 and 11.4: a breach ends the licence at once; it comes back within 30 days after the breach stops. No fine is named.
- Notice, 5.4: 'Contains information from NAME OF ORIGINAL DATABASE, currently made available under the terms of the "Mobility Data Licence"', with links to both.

**OpenStreetMap** is under ODbL as well, and the walks, footpaths, platform counts, outline and border strips are made from it. If the owner offers our data files under ODbL, the site would state: "The walking tables and the joined timetables are derived databases, offered under the Open Database Licence 1.0. They contain data © OpenStreetMap contributors (ODbL) and timetables of the publishers listed in countries/france.md (Licence Ouverte 2.0, with the dates given there)", and for the wider versions "available at transport.data.gouv.fr under the ODbL".

Not read at the source: the licences of the ODbL regional files (catalogue only; the national access point's ODbL text was read) and of most Hauts-de-France coach files. These say "not specified" in the catalogue; the region's geocatalogue says "Licence ODbL". The region's trains: "Utilisation libre sous réserve de mentionner la source (a minima le nom du producteur) et la date de sa dernière mise à jour". Caen links ODbL 1.0.

### Files used in the full version, with their trips per kind of day after removing doubles

<!-- sources: written by prep/france_pack.py -->
<!-- end of sources -->

### Files left out

<!-- left out: written by prep/france_pack.py -->
<!-- end of left out -->

### Files that could not be had

<!-- missing: written by prep/france_pack.py -->
<!-- end of missing -->

## Tiles, residents and paths

- Paths and coastline: OpenStreetMap, ODbL, `https://download.openstreetmap.fr/extracts/europe/france-latest.osm.pbf` (5.9 GB, checksum compared). The graph has 101 million points and was made in one piece (4.2 GB of memory); the tables take about 10 GB. No split by region was needed, so no walk is lost at a seam.
- Outline: the boundary relation is cut off at sea in this extract, so `walking/france_outline.py` builds the land from border and coastline. Monaco, Llívia and the Channel Islands are out, Corsica and 5,460 islands and islets are in: 548,095 km².
- Residents: Kontur Population, CC BY 4.0, `kontur_population_FR_20231101`. 64.5 million of the file's 68.1 million live in our tiles; the rest are overseas or in coastal and border cells whose centre is not on French land.
- Border strips: `border-strip-north.bin` and `border-strip-south.bin` (25 km along the land border, cut at latitude 46.5) and `border-strip-ports.bin` (25 km around 18 ports with ferries abroad or to Corsica, `france-ports.txt`); one file would have been 122 MB. Each is read by itself; they overlap where they meet, so no walk is lost.

## For the owner

1. **ODbL timetables** (SNCF and six regions): yes or no to publishing them, with our joined timetable offered under ODbL. Nothing to click.
2. **Paris** under Licence Mobilités: yes or no, and if yes, joined or as a file of its own.
3. **Lyon (TCL)** needs an account and acceptance of the Licence Mobilités: sign-in page https://data.grandlyon.com/portail/fr/connexion, open a free account there, accept the licence, then request the GTFS file of the TCL network (the page behind the sign-in was not seen).
4. **Châteaubriant (C'Bus)** states no licence: ask the publisher through https://transport.data.gouv.fr/.

## Checks

**Against the published files, without the building code** (`prep/france_check.py`; two of the eight largest files on each kind of day, Paris and SNCF among them, and twelve drawn by lot):

- Packed trips compared with the text files: open 264 of 264, full 267 of 267 as published.
- Published trips looked for in the packed days: open 266 of 268, full 272 of 274. The four that were not found:
  - Cherbourg–Rosslare ferry: it is in, from the Normandy file, with other minutes.
  - One bus of Rouen line 530: that line comes from the Normandy file, whose edition differs.
  - Two trains on the Riviera, in "open" only: the Marseille file, which ranks higher, lists 112 trains in Menton on 10 January, the region's own file 129. The extra ones are lost. With the SNCF file this does not arise.
- Packed day files equal the uncompressed ones, all four kinds of day.
- Every trip of the published version comes from a file under Licence Ouverte 1.0 or 2.0 (counted from the finished files).

**Not checked:**

- No comparison with an official planner: none was found that allows it without a key.
- Whether the platform numbers on the map are complete.
- Licences of the ODbL regional files at the regions' own portals.
- Works that last all January.
