# France

Mainland France and Corsica, joined with Germany, Luxembourg, Belgium and the Netherlands (section "Joining"); not joined with Switzerland, Italy, Spain, Great Britain and Ireland yet. Built with `build_france.sh`; settings in `france-sources.json`, prepared files in `country-data/france/`.

Values stay everywhere: where a bus is missing, a time is an upper limit.

## Three versions out of one switch

`VERSION=open|odbl|full ./build_france.sh` decides which timetables may go in (`versions` in `france-sources.json`). Every trip id starts with the number of its file, so the source of each trip stays visible.

| Version | Timetables | Mon–Thu | Fri | Sat | Sun | Share (Mon–Thu) |
|---|---|---|---|---|---|---|
| open | Licence Ouverte only | 163,974 | 166,524 | 112,758 | 45,179 | 39% |
| odbl | and ODbL | 275,721 | 279,157 | 181,135 | 72,505 | 66% |
| full | and Paris (Licence Mobilités) and files without a stated licence | 419,494 | 423,868 | 274,586 | 134,580 | 100% |

**"odbl" is in `country-data/france/`** since 23 December 2026, by the owner's decision; "publication" in `france-sources.json` says so, and the packing script refuses every other version there. "full" stays back: it mixes ODbL and Licence Mobilités in one set of files, and a few of its files state no licence.

**Licence notice for the published data:** The walking tables and the joined timetables are derived databases, offered under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). They contain data © OpenStreetMap contributors (ODbL) and timetables of the publishers listed below under "Files used" (Licence Ouverte or ODbL as stated there, with the dates given there), available at [transport.data.gouv.fr](https://transport.data.gouv.fr/).

## Additional set: Paris and Lyon

`country-data/france/set-paris-lyon/`, published since 23 December 2026 by the owner's decision, beside France's own files and never joined with them; only the visitor's browser brings the two together.

**Licences.** Timetable files: Mobility Data Licence (Licence Mobilités); `walks-*.bin` (also between their stops and France's) and `footpaths.bin`: ODbL 1.0, © OpenStreetMap contributors. The site has to show, with links to both the database and the licence: "Contains information from [Réseaux urbains et interurbains d'Île-de-France Mobilités (IDFM)](https://transport.data.gouv.fr/datasets/reseau-urbain-et-interurbain-dile-de-france-mobilites), currently made available under the terms of the [Mobility Data Licence](https://data.grandlyon.com/portail/fr/assets/licences/Licence_mobilites_V_02_2021_EN.pdf)." and the same for [Réseau urbain TCL](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-transports-en-commun-lyonnais). It also shows the dates (5.7), the data are refreshed with every timetable round (5.7), and the scripts that change the data stay public (5.8 b).

**File format** (containers of `prep/README.md`):

1. `stations.bin`: as a country's, with numbers of its own from 0.
2. `service-day-<weekday|friday|saturday|sunday>.bin`: as a neighbour's, plus `trip_source` (u8 per trip): the position in `sources` of `set.json`, 0 Paris, 1 Lyon.
3. `walks-coarse.bin`, `walks-split.bin`: `tiles` (u32, rising, only tiles with a walk), `access_offsets` (u32, tiles + 1), `access_stations` (i32, the set's numbers), `access_seconds` (u16, below 65535).
4. A tile's number is its position in France's group "coarse" or "split", counted through the parts of `tiles/tiles.json` from 0.
5. A walk is listed when the stop is within 800 m, or nearer than France's own third stop on a kind of day, or nearer than its nearest train station. No straight lines, none of 18.2 hours or more.
6. `footpaths.bin`: walks between two stops of the set, as a country's.
7. `set.json`: key, name, sources with notices, source of the walks, notes.
8. `built_for` in it: the content hashes of France's tile parts. If France's tiles change, the set has to be built again.
9. `walks-france.bin`: walks on real paths, up to 500 m, between a stop of the set and one of France: `footpath_offsets` (u32, by the set's stops, plus 1), `footpath_targets` (i32, France's station numbers), `footpath_seconds` (u16); as long in either direction, stored once. A pair that is not listed has no walk within the limit: no straight line in its place (of 2,731 pairs within 400 m in a straight line, 407 have none, mostly because of railways, rivers or walls [the cause was not looked at one by one]). Only where a page does not read this file does it estimate these walks: 30 seconds plus 1.2 x the straight line at 4.8 km/h, up to 500 m of path (fitted by the page's build to the real walks of 15 countries). `built_for.stations` is the content hash of France's `built/stations.bin`.
10. The switch is "additional_sets" in France's entry of `countries.json`.

**How to undo it.** Everything: take the name out of "additional_sets" and delete the folder. Only the walks: delete `walks-*.bin` and `footpaths.bin` and let the browser work the walks out in a straight line; the page needs that way built first.

**Build:** `VERSION=paris ./build_france.sh timetable days check set` (after France's own walks). Lyon's file has to be fetched with an account; it goes to `data/france/raw/feeds/65812/feed.zip`.

## Gaps

Departures within 6 km of the city centre, Monday to Thursday, all trains, trams and buses:

- **Complete in all versions:** Marseille, Nice, Nantes, Strasbourg, Bordeaux, Lille, Toulon, Dijon, Clermont-Ferrand, Tours, Orléans, Amiens, Metz, Reims, Mulhouse, Rouen, Caen, Brest, Besançon, Pau, Avignon, Perpignan (without the SNCF trains in "open").
- **From "odbl" on:** Toulouse, Rennes, Montpellier, Grenoble, Angers, Limoges, Poitiers, and the SNCF trains.
- **Only in the full version:** Paris (722,000 departures): metro, RER, trams and buses. In the published version they come from the additional set.
- **Town networks:** about 200 files lie on static.data.gouv.fr, which reset every connection on 22 and 23 December 2026. On 23 December 190 of them came from the copy that the national access point keeps and links on the page of each file (`prep/france_copies.py`; robots.txt and the terms allow it, no refusal). 111 of them are in use, the others hold nothing the regional files lack, are expired, or are for pupils only. Of 778 towns with 12,000 residents and more, 22 instead of 95 now have fewer than 20 departures per 1,000 residents within 3 km.
- **Still missing among the larger towns:** Châtellerault (its copy expired in October 2025), Saumur (a file without dated trips), Senlis. Few departures, cause not looked at: Melun, Lunel, Pontarlier, Pamiers, Sallanches, Les Herbiers, La Flèche, Châteaudun. Lyon stands in the additional set.
- **Holiday timetable only:** Compiègne, Vitrolles, Salon-de-Provence, Morlaix, Monaco, the network Libellule and the boats to Arz. Their files end on 31 December, 2 or 3 January and hold nothing but the Christmas holidays; a Wednesday stands in for Monday to Friday, so there are rather too few trips. Load them again in January.
- **A December week** (10 to 13 or 17 and 18 December) in place of January, because the file ends before: Ajaccio, Bastia, Chalon-sur-Saône, Auxerre, Nevers, Carcassonne, Castres, Dax, Sens and about 25 smaller networks. The table below names the dates.
- **Corsica** can be reached by the ships of Corsica Linea (Marseille to Ajaccio, Bastia, L'Île-Rousse and Propriano, about every other night, check-in 90 minutes, assumed). Corsica Ferries and the Corsican trains have no trips on the days looked at.
- **Trains Paris - Milano** end at Modane: the operator's file ends there.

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

- No French file names platforms. Every stop a file has is kept with its `parent_station`; for the size of the train stations the platform numbers of OpenStreetMap are counted (`walking/france_platforms.py`), and the 84 stations with at least 8 stand in `countries.json` as `platform_counts`. So the size of the large stations rests on the map. Open: Strasbourg (14 platforms, 650 trains) is "largest"; Nancy, Metz, Marseille, Mulhouse, Nice, Reims, Sélestat and Gare de l'Est are "large". Full: Strasbourg again, and 28 "large" ones such as Lyon Part-Dieu (12), Bordeaux (15), Rennes (10) and Montparnasse (24), because they have fewer than 500 trains a day. Lille Flandres (17 platforms, 567 trains) keeps the 5 minutes its file gives.
- Change times below a minute in the files (mostly 0) are not used: 539 stations in open, 878 in full; the ordinary times hold there.
- **Time zones** (corrected on 23 December 2026, found by the Italian build): the file of Trenitalia France (81653) is in UTC, as its `agency.txt` says, and is put on the French clock (one hour later in winter). Before, its trains (18 on a weekday) ran one hour too early. Of the 147 files used it is the only one on another clock; Eurostar and DK'BUS name Brussels and Renfe names Madrid, which is the same time. Published times in "open" and "full" (not published) still have the old hour.
- **On-demand buses with invented times are closed** (`prep/invented_times.py`, 23 December 2026): some on-demand lines stand in their file as a list of all stops of an area at one minute, or one or two minutes apart up to 23 km on; a passenger would have crossed the area in no time. On these trips nobody can get on or off: 506 / 507 / 530 / 0 trips (Tours R4, R6, R10, R11: 380 on a weekday; ZOU 983, 989, 984, 802, 803; TAD1 at Pont-à-Mousson; the 17 lines TAD 45-30 to 45-46 of the Loiret; and single trips of the lines 150 and 159 (Mobigo), 376 (Cassis), 57R105 and 481, 4 of them on a weekday). In the additional set 59 / 59 / 44 / 3 (evening buses "Soir" of five areas, TàD Haut Val d'Oise, 1 of 5 TàD Marne et Brie). On-demand lines with usable times stay. The list: run the program on the day files of commit a074967. `timetable.zip` still holds them as published, and their stops keep their number even if nothing else calls there.
- **Stops in the wrong place** (`countries/france-repairs.json`): Le Bosplot, CFA BTP in Sarreguemines and the town hall of Roullet have a place that cannot be right, and the right one is not known: nobody can get on or off there on the lines named. Another 61 pairs of neighbouring stops of the weekday are still too fast (`checks/wrong_stations_live.py`), most because the file gives two stops the same minute.
- London St Pancras is on the French clock, like the rest of the Eurostar file (both directions take 138 to 148 minutes). The same holds for Rosslare as far as the length of the crossings shows.
- The RER lines A to E count as S-Bahn (`prep/change_scheme.py`), Transilien as trains. There is no line called S plus a number.
- Own values: the Paris region gives a time for every way between two platforms (about 2 to 15 minutes); each station gets the middle one, for example Gare Saint-Lazare 8.4 minutes. Elsewhere values under five minutes at a train station come from bus operators and are not used there. Nantes gives 10 minutes.
- One station can stand in two files under two names ("Strasbourg", "Gare de Strasbourg"); if so, both stay, with a walk between them. In Paris the halls of the main-line stations are stations of their own in the SNCF file.
- Stops without a usable position, left out of their trips: 12 in Grand Est (MOVIA, around Toul), "La Grand Vigne" (Ardèche) and "Raspail" (Saint-Étienne, position far off). No foreign stop is affected.

## Prepared for the common rebuild (not published yet)

The days were built again on 23 December 2026 from the same joined timetable with the common rules (`prep/wrong_places.py`), for the published version and for Paris + Lyon.

- **Numbers:** all 116,340 and 19,381 stations keep their number, name, place and change times. 63 stations have no trip left, most of them in the Luberon. Trip numbers change, so the links with the neighbours have to be joined again. The walks are calculated again with the common program for longer walks, once the days are final.
- **On-demand buses, France:** of the 506 / 507 / 530 / 0 closed trips 443 / 444 / 468 / 0 come back with times that can be driven (some split in two), the 17 lines TAD 45-30 to 45-46 of the Loiret among them. 63 / 63 / 62 / 0 are left out, because one minute lists more stops than a bus reaches in 90 minutes (ZOU lines around Apt, Pertuis and Vaison-la-Romaine). None stays closed.
- **On-demand buses, Paris and Lyon:** of 59 / 59 / 44 / 3 closed trips 54 / 54 / 44 / 3 come back, the evening lines "Soir" among them; 5 / 5 / 0 / 0 are left out for the same reason (TàD Haut Val d'Oise).
- **Rule 4 is wider than in version ea8a248** (decided by the lead session): stops that count on by the same one or two minutes at more than 60 km/h, and 8 stops or more at one second, are lists as well. What the wider rule does to other countries has not been measured.
- **Too fast pairs of stops:** none left in either version (before: 61 on a weekday in France). For this 289 other trips of a weekday in France and 5 in Paris + Lyon got other times or lost a call.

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

**The published version.** For all 145 files in it the official page at the national access point was read (`prep/france_licences.py`, 22 and 23 December 2026), and each page states the licence given in the list below: 53 ODbL, the others Licence Ouverte. For SNCF, Brittany, Pays de la Loire, Occitanie and Toulouse the publisher's own data site says ODbL too. The sites of Auvergne-Rhône-Alpes (403) and Nouvelle-Aquitaine did not show it to a script. Of the Licence Ouverte files 95 data sets state Licence Ouverte 2.0, two (Bordeaux Métropole 83024 and Royan 79499) version 1.0, which is as open and asks for the same credit. No publisher's text there says otherwise. Grand Est confirms it on [its own page](https://www.fluo.grandest.fr/reutiliser-fluo): "Les données d'offres théoriques des réseaux de transport public sont diffusées sous Licence Ouverte 2.0". The pages at data.gouv.fr could not be opened (connection reset). The Grand Est and Normandy files hold SNCF regional trains too: the regions publish these under Licence Ouverte, SNCF publishes its own file under ODbL.

**Licence Mobilités**, from the English text of February 2021:

- Derived data, 5.5 b: "the Extraction or Re-use of all or a Substantial Part of the Content in a new database constitutes a Derived Database".
- Sharing, 5.6 d: the sharing clause "concerns information of the same nature, of the same granularity, of the same temporal conditions and of the same geographical scope". Only then must the result be published at the national access point, in the original format.
- Copy, 5.8: whoever uses a derived database in public must give people the whole of it, or a file with "the method used to make such changes" (the scripts here).
- Fresh data, 5.7: "Re-use is based on an up-to-date exploitation of the database"; "the Licensee shall refresh its data as much as possible". It gives no exception for a map of sample days. A dated map that says its dates does not mislead about the "update date", but the duty to refresh is there. Our reading: load Paris again with every timetable round and show the dates.
- Purpose, 5.2: use must fit the public mobility strategy, first of all more public transport. A transit map does. In case of a dispute there is a written notice and at least three working days to put it right.
- Other licences, 5.5 a and e: only the licence itself, a later version, or one that a named body has declared compatible. No such declaration for ODbL was found. 5.6 a allows an *aggregation* of databases in which each keeps its own licence, so Paris as a file of its own beside the rest is safer than one joined file.
- **One joined set of files with Paris cannot be published.** ODbL 4.4 lets a database derived from an ODbL one be used in public "only under the terms of" ODbL and forbids adding contents that do not fit it; the Licence Mobilités asks for its own terms (5.5), and no declaration of compatibility between the two was found. The files of "full" (stations, days, change times, walks) mix both. So Paris is built alone: `VERSION=paris` makes stations, days, change times and a timetable from the Paris file only. Side by side the two are an aggregation (5.6 a) and a "Collective Database" (ODbL 4.5 a); only the visitor's browser brings them together.
- The walks from tiles to the stops of Paris and Lyon are measured on OpenStreetMap paths (ODbL). 5.6 d limits the sharing duty to "information of the same nature", which walking times are not. Decided by the owner on 23 December 2026: they are published in files of their own under ODbL, holding only our tile numbers, our stop numbers and seconds. This is our reading, not legal advice.
- End, 11.1 and 11.4: a breach ends the licence at once; it comes back within 30 days after the breach stops. No fine is named.
- Notice, 5.4: 'Contains information from NAME OF ORIGINAL DATABASE, currently made available under the terms of the "Mobility Data Licence"', with links to both.

**OpenStreetMap** is under ODbL as well, and the walks, footpaths, platform counts, outline and border strips are made from it. The notice at the top of this file covers both.

Not read at the source: the licences of most Hauts-de-France coach files. These say "not specified" in the catalogue; the region's geocatalogue says "Licence ODbL". The region's trains: "Utilisation libre sous réserve de mentionner la source (a minima le nom du producteur) et la date de sa dernière mise à jour". Caen links ODbL 1.0.

### Files used, with their trips per kind of day in the full version after removing doubles

The last column counts the published version; "–" means that the file is not in it. These files have to be named on the site.

<!-- sources: written by prep/france_pack.py -->
| File | Network | Publisher | Licence | Updated | Mon–Thu | Fri | Sat | Sun | Dates other than 7–10 Jan | Published version, Mon–Thu |
|---|---|---|---|---|---|---|---|---|---|---|
| 83582 | [Réseau SNCF TGV, Intercités et TER](https://transport.data.gouv.fr/datasets/horaires-sncf) | SNCF | ODbL 1.0 | 2026-12-21 | 10,853 | 11,114 | 6,326 | 5,599 | saturday 02.01., sunday 03.01. | 10853 |
| 80921 | [Réseaux urbains et interurbains d'Île-de-France Mobilités (IDFM)](https://transport.data.gouv.fr/datasets/reseau-urbain-et-interurbain-dile-de-france-mobilites) | Île-de-France Mobilités | Licence Mobilités | 2026-12-21 | 142,391 | 143,337 | 95,881 | 65,717 | sunday 17.01. | – |
| 83634 | [Agrégat des réseaux urbains et interurbains du Grand Est](https://transport.data.gouv.fr/datasets/agregat-des-reseaux-urbains-et-interurbains-en-region-grand-est) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-12-21 | 30,662 | 30,727 | 18,409 | 6,100 |  | 30662 |
| 82321 | [Agrégat des réseaux urbains et interurbains de Nouvelle Aquitaine](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-nva-mobilite-agreges-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 29,800 | 29,954 | 18,223 | 5,032 |  | 29800 |
| 81969 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-12-21 | 18,322 | 18,368 | 13,063 | 6,750 |  | 18322 |
| 81559 | [Agrégat des réseaux urbains et interurbains de Bretagne](https://transport.data.gouv.fr/datasets/base-de-donnees-multimodale-transports-publics-en-bretagne-korrigo-gtfs) | Région Bretagne | ODbL 1.0 | 2026-12-21 | 17,617 | 17,759 | 12,271 | 3,856 |  | 17617 |
| 79818 | [Agrégat des réseaux urbains et interurbains des Pays de la Loire](https://transport.data.gouv.fr/datasets/arrets-horaires-et-circuits-des-lignes-de-transports-en-commun-en-pays-de-la-loire-gtfs-destineo-reseaux-aom-aleop-1) | Région des Pays de la Loire | ODbL 1.0 | 2026-12-21 | 15,662 | 15,834 | 10,340 | 3,475 |  | 15662 |
| 78904 | [Agrégat des réseaux urbains et interurbains d'Auvergne-Rhône-Alpes](https://transport.data.gouv.fr/datasets/agregat-oura) | Oùra | ODbL 1.0 | 2026-12-22 | 16,265 | 16,336 | 7,435 | 1,959 |  | 16265 |
| 81942 | [Agrégat des réseaux urbains et interurbains de Normandie](https://transport.data.gouv.fr/datasets/base-de-donnees-multimodale-des-reseaux-de-transport-public-normands) | Syndicat mixte Atoumod | Licence Ouverte 2.0 | 2026-12-21 | 14,535 | 14,642 | 10,127 | 3,250 |  | 14535 |
| 83521 | [Agrégat des réseaux urbains et interurbains du Centre-Val-de-Loire](https://transport.data.gouv.fr/datasets/arrets-itineraires-et-horaires-theoriques-des-reseaux-de-transport-des-membres-de-jvmalin) | JVMALIN | ODbL 1.0 | 2026-12-20 | 10,437 | 10,552 | 6,604 | 1,659 |  | 10437 |
| 81026 | [Réseau interurbain liO Occitanie](https://transport.data.gouv.fr/datasets/reseau-lio-occitanie) | Région Occitanie / Pyrénées Méditerranée | ODbL 1.0 | 2026-12-21 | 3,673 | 3,723 | 1,217 | 512 |  | 3673 |
| 81678 | [Réseau urbain Tisséo](https://transport.data.gouv.fr/datasets/tisseo-reseau-transport-urbain-toulousain) | Toulouse métropole | ODbL 1.0 | 2026-12-21 | 12,839 | 12,841 | 8,194 | 4,633 |  | 12839 |
| 81995 | [Réseau urbain ilévia](https://transport.data.gouv.fr/datasets/ilevia-localisation-des-arrets-bus-metro-et-tram-gtfs) | Métropole Européenne de Lille | Licence Ouverte 2.0 | 2026-12-21 | 9,221 | 9,225 | 7,406 | 3,768 |  | 9221 |
| 83178 | [Réseau urbain Lignes d'Azur](https://transport.data.gouv.fr/datasets/donnees-statiques-et-dynamiques-du-reseau-de-transport-lignes-dazur) | Métropole Nice Côte d'Azur | Licence Ouverte 2.0 | 2026-12-20 | 6,648 | 6,642 | 4,906 | 3,077 |  | 6648 |
| 64973 | [Réseau urbain Astuce](https://transport.data.gouv.fr/datasets/donnees-statiques-et-temps-reel-du-reseau-astuce-metropole-rouen-normandie) | Métropole Rouen Normandie | Licence Ouverte 2.0 | 2026-12-21 | 127 | 127 | 28 | 0 |  | 127 |
| 67595 | [SNCF Transilien](https://transport.data.gouv.fr/datasets/horaires-des-lignes-transilien-1) | SNCF | ODbL 1.0 | 2026-12-21 | 0 | 0 | 0 | 45 |  | 5238 |
| 83459 | [Réseau urbain TAG](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-tag) | Syndicat Mixte des Mobilités de l'Aire Grenobloise | ODbL 1.0 | 2026-12-18 | 5,376 | 5,378 | 3,499 | 1,913 |  | 5376 |
| 84199 | [Réseau urbain TaM](https://transport.data.gouv.fr/datasets/offre-de-transport-tam-en-temps-reel-gtfs-rt-urbain-et-suburbain) | Montpellier Méditerranée Métropole | ODbL 1.0 | 2026-12-21 | 4,689 | 4,728 | 3,724 | 1,928 |  | 4689 |
| 84170 | [Réseau urbain SETRAM](https://transport.data.gouv.fr/datasets/gtfs-du-reseau-des-transports-bus-et-tramway-setram-circulant-sur-le-territoire-le-mans-metropole) | SETRAM | Licence Ouverte 2.0 | 2026-12-21 | 2,551 | 4,357 | 3,623 | 1,937 |  | 2551 |
| 81023 | [Réseau urbain STAS](https://transport.data.gouv.fr/datasets/horaires-du-reseau-stas) | Saint-Etienne Métropole | Licence Ouverte 2.0 | 2026-12-21 | 4,303 | 4,294 | 2,483 | 849 |  | 4303 |
| 79560 | [Réseau urbain Mistral](https://transport.data.gouv.fr/datasets/reseau-de-transport-urbain-de-la-metropole-toulon-provence-mediterranee) | Métropole Toulon Provence Méditerranée | Licence Ouverte 2.0 | 2026-12-03 | 3,715 | 3,728 | 2,598 | 917 |  | 3715 |
| 80742 | [Réseau urbain DiviaMobilités](https://transport.data.gouv.fr/datasets/gtfs-diviamobilites) | DiviaMobilités | Licence Ouverte 2.0 | 2026-12-21 | 3,639 | 3,643 | 2,693 | 1,061 |  | 3639 |
| 80590 | [Réseau urbain Ginko](https://transport.data.gouv.fr/datasets/gtfs-et-siri-du-reseau-ginko-besancon-lignes-urbaines-et-periurbaines) | GRAND BESANCON METROPOLE | Licence Ouverte 2.0 | 2026-12-21 | 2,910 | 2,910 | 1,932 | 505 |  | 2910 |
| 80694 | [Réseau urbain et périurbain Fil Bleu](https://transport.data.gouv.fr/datasets/fil-bleu-syndicat-des-mobilites-gtfs-gtfs-rt) | Tours Métropole Val de Loire | Licence Ouverte 2.0 | 2026-11-27 | 371 | 377 | 366 | 6 |  | 371 |
| 83465 | [Réseau urbain T2C](https://transport.data.gouv.fr/datasets/syndicat-mixte-des-transports-en-commun-de-lagglomeration-clermontoise-smtc-ac-reseau-t2c-gtfs-gtfs-rt) | Clermont Auvergne Métropole | Licence Ouverte 2.0 | 2026-12-12 | 2,641 | 2,647 | 1,784 | 700 |  | 2641 |
| 84037 | [Réseau urbain LiA](https://transport.data.gouv.fr/datasets/reseau-de-transport-en-commun-lia-gtfs-siri) | Réseau de transport en commun Le Havre Seine Métropole LiA | ODbL 1.0 | 2026-12-21 | 2,499 | 2,499 | 1,810 | 980 |  | 2499 |
| 84115 | [Réseau urbain Orizo](https://transport.data.gouv.fr/datasets/reseau-orizo-grand-avignon) | Grand Avignon | Licence Ouverte 2.0 | 2026-11-17 | 2,292 | 2,336 | 1,812 | 513 |  | 2292 |
| 82137 | [Réseau interurbain bus Proximité ZOU !](https://transport.data.gouv.fr/datasets/lignes-des-reseaux-transport-zou-provence-alpes-cote-d-azur-proximite-3-3) | Région Provence-Alpes-Côte-d'Azur | Licence Ouverte 2.0 | 2026-12-21 | 2,235 | 2,269 | 1,378 | 622 |  | 2235 |
| 80100 | [Réseau urbain Sibra](https://transport.data.gouv.fr/datasets/offre-de-transports-sibra-a-annecy-gtfs) | Sibra | ODbL 1.0 | 2026-12-07 | 1,833 | 1,833 | 1,482 | 242 |  | 1833 |
| 79420 | [Réseau urbain Palmbus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-gtfs-gtfs-rt-du-reseau-palmbus-cannes-pays-de-lerins) | Palmbus | Licence Ouverte 2.0 | 2026-12-19 | 1,717 | 1,728 | 1,464 | 669 |  | 1717 |
| 82900 | [Réseau urbain et scolaire Sankéo](https://transport.data.gouv.fr/datasets/gtfs-sankeo) | Sankéo | Licence Ouverte 2.0 | 2026-12-17 | 1,539 | 1,518 | 883 | 312 |  | 1539 |
| 80223 | [Réseau urbain Ametis](https://transport.data.gouv.fr/datasets/ametis) | Ametis | Licence Ouverte 2.0 | 2026-12-14 | 1,451 | 1,451 | 1,014 | 315 |  | 1451 |
| 83881 | [Réseau urbain et scolaire Ycéo](https://transport.data.gouv.fr/datasets/yceo-arrets-horaires-et-lignes-urbaines-et-scolaires-gtfs-1) | Saint-Nazaire agglo - La CARENE | Licence Ouverte 2.0 | 2026-12-21 | 1,138 | 1,139 | 704 | 244 |  | 1138 |
| 38888 | [Réseau interurbain - Puy-de-Dôme (63)](https://transport.data.gouv.fr/datasets/reseau-interurbain-cars-region-puy-de-dome-63) | Région Auvergne-Rhône-Alpes | ODbL 1.0 | 2026-11-26 | 1,381 | 1,403 | 145 | 56 |  | 1381 |
| 83620 | [Trains régionaux Hauts-de-France mobilités](https://transport.data.gouv.fr/datasets/horaires-theoriques-de-loffre-du-reseau-ferre-regional-de-transport) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 0 | 0 | 0 | 1 |  | – |
| 81474 | [Réseau interurbain BreizhGo TER](https://transport.data.gouv.fr/datasets/breizhgo-ter) | Région Bretagne | ODbL 1.0 | 2026-11-19 | 9 | 7 | 1 | 3 |  | 9 |
| 80459 | [Réseau urbain TeMo'b](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-temob-syndicat-mixte-des-transports-urbains-thionville-fensch) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-10-28 | 1,270 | 1,270 | 787 | 44 |  | 1270 |
| 82285 | [Réseau interurbain Express ZOU !](https://transport.data.gouv.fr/datasets/lignes-des-reseaux-transport-zou-provence-alpes-cote-d-azur-express-3-3) | Région Provence-Alpes-Côte-d'Azur | Licence Ouverte 2.0 | 2026-12-21 | 186 | 188 | 177 | 145 |  | 186 |
| 81822 | [Réseau interurbain et scolaire - Oise (60)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-60-oise-1) | Région Hauts-de-France | not named in the catalogue | 2026-09-07 | 975 | 970 | 63 | 0 |  | – |
| 81820 | [Réseau interurbain et scolaire - Oise (60)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-60-oise-1) | Région Hauts-de-France | not named in the catalogue | 2026-09-07 | 958 | 961 | 59 | 16 |  | – |
| 81829 | [Réseau interurbain et scolaire - Nord (59)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-59-nord) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 932 | 914 | 260 | 10 |  | – |
| 81018 | [Réseau urbain TUL](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-de-laval-agglomeration-gtfs) | LAVAL Agglomération | ODbL 1.0 | 2026-11-16 | 830 | 858 | 540 | 63 |  | 830 |
| 83368 | [Réseau urbain beeMob](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-de-transports-beemob-beziers-mediterranee) | Réseau beeMob - Transports en commun de l'Agglomération Béziers Méditerranée | ODbL 1.0 | 2026-12-14 | 832 | 832 | 673 | 229 |  | 832 |
| 81575 | [Réseau urbain Sète Agglopole Mobilité](https://transport.data.gouv.fr/datasets/reseau-bus-sete-agglopole-mobilite) | Sète Agglopole Méditerranée | Licence Ouverte 2.0 | 2026-12-14 | 816 | 816 | 669 | 260 |  | 816 |
| 81828 | [Réseau interurbain et scolaire - Nord (59)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-59-nord) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 786 | 786 | 243 | 15 |  | – |
| 82661 | [Réseau urbain Citibus](https://transport.data.gouv.fr/datasets/offre-de-transport-communaute-dagglomeration-le-grand-narbonne) | Le Grand Narbonne Communauté d'Agglomération | Licence Ouverte 2.0 | 2026-10-30 | 780 | 781 | 455 | 22 |  | 780 |
| 83807 | [Réseau urbain SITAC](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-aux-formats-gtfs-et-gtfs-rt-du-reseau-sitac) | Syndicat Intercommunal des Transports urbains de l’Agglomération du Calaisis | Licence Ouverte 2.0 | 2026-11-30 | 739 | 741 | 673 | 111 |  | 739 |
| 84361 | [Réseau urbain Le Bus](https://transport.data.gouv.fr/datasets/reseau-transport-urbain-le-bus) | Estérel Côte d'Azur Agglomération | Licence Ouverte 2.0 | 2026-12-17 | 688 | 687 | 385 | 106 |  | 688 |
| 81821 | [Réseau interurbain et scolaire - Oise (60)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-60-oise-1) | Région Hauts-de-France | not named in the catalogue | 2026-09-07 | 678 | 686 | 110 | 36 |  | – |
| 51449 | [Réseau urbain Marinéo](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-de-transport-marineo) | Communauté d'agglomération du Boulonnais | Licence Ouverte 2.0 | 2026-07-22 | 631 | 633 | 534 | 116 |  | 631 |
| 82169 | [Réseau interurbain - Pas-de-Calais (62)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-interurbain-62-pas-de-calais-1) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 596 | 597 | 351 | 23 |  | – |
| 52937 | [Réseau urbain Ruban](https://transport.data.gouv.fr/datasets/reseau-ruban) | Communauté d'agglomération Porte de l'Isère | ODbL 1.0 | 2026-10-21 | 20 | 20 | 21 | 0 |  | 20 |
| 83462 | [Réseau urbain Transports du Pays Voironnais](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-transport-du-pays-voironnais) | Syndicat Mixte des Mobilités de l'Aire Grenobloise | ODbL 1.0 | 2026-12-21 | 561 | 561 | 254 | 0 |  | 561 |
| 81794 | [Réseau urbain Tougo](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-tougo) | Syndicat Mixte des Mobilités de l'Aire Grenobloise | ODbL 1.0 | 2026-11-24 | 538 | 535 | 105 | 74 |  | 538 |
| 71223 | [Réseau urbain Ondéa](https://transport.data.gouv.fr/datasets/ctlb-donnees-theoriques-et-rt-aix-les-bains-lac-du-bourget) | Ondéa - COMPAGNIE DE TRANSPORT DU LAC DU BOURGET-CTLB | Licence Ouverte 2.0 | 2026-12-10 | 1 | 1 | 0 | 0 |  | 1 |
| 81072 | [Réseau urbain AXO](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-axo-communaute-dagglomeration-creil-sud-oise) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-21 | 484 | 484 | 290 | 95 |  | 484 |
| 84078 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-09-11 | 462 | 479 | 205 | 47 |  | 462 |
| 81832 | [Réseau interurbain et scolaire - Nord (59)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-59-nord) | Région Hauts-de-France | not named in the catalogue | 2026-12-20 | 483 | 482 | 125 | 14 |  | – |
| 79499 | [Réseau urbain Cara'bus](https://transport.data.gouv.fr/datasets/donnees-gtfs-du-reseau-de-transport-public-cara-bus) | Communauté d'Agglomération Royan Atlantique | Licence Ouverte | 2026-08-24 | 466 | 466 | 317 | 0 |  | 466 |
| 81547 | [Réseau urbain L'Agglo en Bus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reels-du-reseau-de-transports-lagglo-en-bus-communaute-dagglomeration-gap-tallard-durance) | Communauté d'Agglomération Gap-Tallard-Durance | Licence Ouverte 2.0 | 2026-12-17 | 463 | 463 | 366 | 0 |  | 463 |
| 81074 | [Réseau urbain Corolis](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-corolis-urbain-communaute-dagglomeration-du-beauvaisis) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-11-30 | 459 | 459 | 455 | 85 |  | 459 |
| 84247 | [Réseau interurbain - Savoie (73)](https://transport.data.gouv.fr/datasets/reseau-interurbain-cars-region-savoie-73) | Région Auvergne-Rhône-Alpes | ODbL 1.0 | 2026-12-11 | 164 | 178 | 421 | 230 |  | 164 |
| 83629 | [Navettes saisonnières Val d'Isère](https://transport.data.gouv.fr/datasets/navettes-val-disere) | Communauté de Communes Haute-Tarentaise | Licence Ouverte 2.0 | 2026-12-15 | 415 | 415 | 415 | 415 |  | 415 |
| 82170 | [Réseau interurbain - Aisne (02)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-interurbain-02-aisne) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 370 | 380 | 192 | 56 |  | – |
| 83429 | [Réseau urbain Mouv'enbus](https://transport.data.gouv.fr/datasets/reseau-transport-mouv-enbus-agglomeration-provence-verte) | Communauté d'Agglomération Provence Verte | Licence Ouverte 2.0 | 2026-08-26 | 342 | 345 | 66 | 0 |  | 342 |
| 82277 | [Réseau interurbain - Somme (80)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-interurbain-80-somme) | Région Hauts-de-France | not named in the catalogue | 2026-10-23 | 339 | 335 | 230 | 20 |  | – |
| 83394 | [Réseau urbain Cmonbus](https://transport.data.gouv.fr/datasets/gtfs-reseau-cmonbus) | CA Luberon Monts de Vaucluse | Licence Ouverte 2.0 | 2026-12-11 | 334 | 334 | 109 | 0 |  | 334 |
| 81830 | [Réseau interurbain et scolaire - Nord (59)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-59-nord) | Région Hauts-de-France | not named in the catalogue | 2026-12-21 | 332 | 332 | 146 | 6 |  | – |
| 83112 | [Réseau interurbain Cars Région Express](https://transport.data.gouv.fr/datasets/reseau-interurbain-cars-region-express) | Région Auvergne-Rhône-Alpes | ODbL 1.0 | 2026-11-16 | 269 | 274 | 162 | 125 |  | 269 |
| 81907 | [Réseau urbain TEDbus](https://transport.data.gouv.fr/datasets/reseau-tedbus-lignes-regulieres-dracenie-provence-verdon-agglomeration) | Dracénie Provence Verdon agglomération | Licence Ouverte 2.0 | 2026-08-24 | 237 | 239 | 181 | 18 |  | 237 |
| 81823 | [Réseau interurbain et scolaire - Oise (60)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-du-reseau-routier-regional-de-transport-scolaire-et-interurbain-60-oise-1) | Région Hauts-de-France | not named in the catalogue | 2026-09-07 | 228 | 228 | 16 | 12 |  | – |
| 84228 | [Réseau urbain Alliance](https://transport.data.gouv.fr/datasets/gtfs-reseau-alliance-bus-grand-auch) | Communauté d'agglomération Grand Auch Coeur de Gascogne | Licence Ouverte 2.0 | 2026-12-18 | 225 | 225 | 199 | 4 |  | 225 |
| 80707 | [Réseau urbain TUL](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-urbain-de-laon-tul-gtfs) | Communauté d'Agglomération du Pays de Laon | Licence Ouverte 2.0 | 2026-07-21 | 211 | 211 | 179 | 13 |  | 211 |
| 84024 | [Bacs de Loire en Loire-Atlantique (44)](https://transport.data.gouv.fr/datasets/horaires-des-bacs-de-loire-en-loire-atlantique-gtfs) | Département de Loire-Atlantique | Licence Ouverte 2.0 | 2026-05-13 | 189 | 189 | 175 | 175 |  | 189 |
| 81138 | [Réseau interurbain et TAD zonal Corolis](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-corolis-interurbain-communaute-dagglomeration-du-beauvaisis) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-20 | 166 | 176 | 28 | 0 |  | 167 |
| 83627 | [Navettes saisonnières Tignes](https://transport.data.gouv.fr/datasets/navettes-tignes) | Communauté de Communes Haute-Tarentaise | Licence Ouverte 2.0 | 2026-12-15 | 169 | 169 | 146 | 146 |  | 169 |
| 81034 | [Réseau urbain TOHM](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-tohm-communaute-de-communes-des-pays-doise-et-dhalatte) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-11-20 | 174 | 174 | 22 | 8 |  | 174 |
| 12616 | [Navettes saisonnières Valmobus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-de-la-station-de-ski-valmorel-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-12-19 | 170 | 170 | 170 | 170 |  | 170 |
| 84073 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-11-09 | 162 | 162 | 101 | 43 |  | 162 |
| 64163 | [Réseau urbain Cap’Bus](https://transport.data.gouv.fr/datasets/gtfs-capbus) | Communauté d'Agglomération Hérault Méditerranée | Licence Ouverte 2.0 | 2026-09-01 | 135 | 135 | 102 | 16 |  | 135 |
| 81158 | [TAD réseau AlloTIC](https://transport.data.gouv.fr/datasets/donnees-theoriques-du-reseau-de-transport-a-la-demande-allotic-communaute-dagglomeration-de-la-region-de-compiegne-et-de-la-basse-automne) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-04 | 134 | 134 | 134 | 0 |  | 134 |
| 84077 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-12-14 | 125 | 129 | 59 | 48 |  | 125 |
| 81054 | [Réseau urbain Lib'Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-libbus-communaute-de-communes-du-pays-noyonnais) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-14 | 124 | 124 | 87 | 0 |  | 125 |
| 11725 | [Réseau urbain Figeac - Le Bus](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-figeac-le-bus-gtfs) | Zenbus | ODbL 1.0 | 2026-11-06 | 119 | 119 | 92 | 0 |  | 119 |
| 82199 | [Réseau européen Eurostar](https://transport.data.gouv.fr/datasets/eurostar-gtfs-plan-de-transport-et-temps-reel) | Eurostar | Licence Ouverte 2.0 | 2026-12-22 | 101 | 105 | 80 | 96 |  | 101 |
| 8487 | [Réseau urbain TUM](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-max-mende-mobilites-bus-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-09-04 | 113 | 113 | 17 | 0 |  | 113 |
| 81042 | [Réseau urbain et interurbain Aire’MOB](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-airemob-communaute-de-communes-de-laire-cantilienne) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-11-20 | 103 | 103 | 65 | 11 |  | 103 |
| 84074 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-11-24 | 104 | 102 | 14 | 3 |  | 104 |
| 80415 | [Réseau interurbain Fluo Grand-Est - Aube (10)](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-fluo-grand-est-aube-10) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-12-18 | 6 | 6 | 6 | 0 |  | 6 |
| 84075 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-12-16 | 70 | 88 | 51 | 8 |  | 70 |
| 81056 | [Réseau urbain Le Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-le-bus-communaute-de-communes-du-clermontois) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-20 | 84 | 84 | 32 | 0 |  | 84 |
| 84076 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-09-30 | 82 | 84 | 31 | 7 |  | 82 |
| 82729 | [Navettes saisonnières Transaltitude - Isère](https://transport.data.gouv.fr/datasets/desserte-des-stations-de-ski-iseroises-transaltitude-38) | Région Auvergne-Rhône-Alpes | ODbL 1.0 | 2026-12-10 | 24 | 32 | 71 | 48 |  | 24 |
| 81070 | [Réseau urbain Sablons Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-sablons-bus-communaute-de-communes-des-sablons) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-21 | 59 | 59 | 0 | 0 |  | 59 |
| 84087 | [Réseau urbain LISATIS](https://transport.data.gouv.fr/datasets/reseau-de-transport-urbain-lisatis) | SPL D'UN POINT A L'AUTRE | Licence Ouverte 2.0 | 2026-11-17 | 58 | 58 | 13 | 0 |  | 58 |
| 84072 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-10-21 | 38 | 49 | 34 | 1 |  | 38 |
| 81252 | [Réseau urbain A Citadina](https://transport.data.gouv.fr/datasets/reseau-a-citadina-porto-vecchio-horaires-theoriques-et-temps-reel) | Communauté de Communes du Sud Corse | Licence Ouverte 2.0 | 2026-11-11 | 48 | 48 | 48 | 24 |  | 48 |
| 78387 | [Navettes hivernales de l'Alpe d'Huez](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-des-navettes-hivernales-de-lalpe-dhuez-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-12-19 | 40 | 40 | 40 | 40 |  | 40 |
| 81068 | [Réseau urbain PassThelle Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-pass-thelle-bus-communaute-de-communes-thelloise) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-21 | 38 | 38 | 17 | 0 |  | 38 |
| 84336 | [Réseau Mobilifées](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-mobilifees-roche-aux-fees-communaute) | Roche aux Fées Communauté | Licence Ouverte 2.0 | 2026-09-01 | 37 | 37 | 0 | 0 |  | 37 |
| 84089 | [Réseau urbain ST SULPICE LA POINTE](https://transport.data.gouv.fr/datasets/reseau-de-transport-urbain-de-la-ville-de-st-sulpice-la-pointe) | SPL D'UN POINT A L'AUTRE | Licence Ouverte 2.0 | 2026-08-31 | 36 | 36 | 0 | 0 |  | 36 |
| 10230 | [Navette Aéroport de Bordeaux](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-bordeaux-navettes-aeroport-30-direct-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-11-09 | 29 | 29 | 23 | 23 |  | 29 |
| 81519 | [Réseau urbain Hoplà](https://transport.data.gouv.fr/datasets/donnees-theoriques-du-reseau-hopla-communaute-de-communes-de-la-plaine-destrees) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-20 | 30 | 30 | 0 | 0 |  | 30 |
| 82619 | [Réseau urbain Pybus](https://transport.data.gouv.fr/datasets/gtfs-pybus-le-reseau-urbain-de-parthenay) | Alliance Atlantique | Licence Ouverte 2.0 | 2026-11-13 | 27 | 27 | 14 | 0 |  | 27 |
| 84341 | [Réseau PACO](https://transport.data.gouv.fr/datasets/horaires-des-lignes-dautocar-paco-gtfs) | PACO | Licence Ouverte 2.0 | 2026-12-22 | 8 | 24 | 27 | 25 | weekday 21.01., friday 15.01., saturday 16.01., sunday 17.01. | 8 |
| 8597 | [Réseau urbain RespiRé](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-respire-ile-de-re-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-09-28 | 22 | 22 | 22 | 0 |  | 22 |
| 83467 | [Réseau urbain Pays des Ecrins](https://transport.data.gouv.fr/datasets/transports-en-commun-pays-des-ecrins) | Communauté de Communes du Pays des Écrins | Licence Ouverte 2.0 | 2026-12-21 | 20 | 20 | 20 | 20 |  | 20 |
| 81653 | [Réseau national Trenitalia France](https://transport.data.gouv.fr/datasets/horaires-des-trains-trenitalia-france) | TRENITALIA FRANCE | Licence Ouverte 2.0 | 2026-12-22 | 18 | 18 | 16 | 16 |  | 18 |
| 83427 | [Réseau maritime Brittany Ferries](https://transport.data.gouv.fr/datasets/horaires-des-traversees-brittany-ferries) | Brittany Ferries | Licence Ouverte 2.0 | 2026-12-16 | 2 | 2 | 2 | 1 |  | 2 |
| 84190 | [Réseau urbain OZ'CAR](https://transport.data.gouv.fr/datasets/ozcar-navette-intercommunale) | Communauté de Communes Coeur du Var | Licence Ouverte 2.0 | 2026-09-02 | 16 | 16 | 0 | 0 |  | 16 |
| 84352 | [Réseau Couesnon Connexion](https://transport.data.gouv.fr/datasets/reseau-couesnon-connexion) | Couesnon Marches de Bretagne | Licence Ouverte 2.0 | 2026-11-02 | 15 | 15 | 0 | 0 |  | 15 |
| 82386 | [Réseau européen AVE Renfe](https://transport.data.gouv.fr/datasets/horaires-ave-espagne-france) | RENFE VIAJEROS SOCIEDAD MERCANTIL ESTATAL SA | Licence Ouverte 2.0 | 2026-12-21 | 10 | 10 | 10 | 10 |  | 10 |
| 84323 | [Réseau urbain A Balanina](https://transport.data.gouv.fr/datasets/gtfs-communaute-dile-rousse-balagne-a-balanina) | Collectivité de Corse | Licence Ouverte 2.0 | 2026-12-21 | 4 | 2 | 0 | 0 | weekday 12.01. | 4 |
| 83643 | [Réseau urbain TADAO](https://transport.data.gouv.fr/datasets/gtfs-tadao) | TADAO | ODbL 1.0 | 2026-12-21 | 2,847 | 2,849 | 1,974 | 363 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 2847 |
| 82683 | [Réseau urbain DK'BUS](https://transport.data.gouv.fr/datasets/offre-de-transports-reseau-dk-bus-de-la-communaute-urbaine-de-dunkerque-gtfs) | Communauté Urbaine de Dunkerque / Réseau Dk Bus | ODbL 1.0 | 2026-10-20 | 1,546 | 1,546 | 1,336 | 626 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 1546 |
| 79847 | [Réseau urbain TCAT](https://transport.data.gouv.fr/datasets/donnees-tcat-troyes-champagne-metropole-1) | TCAT - Transports en Commun de l'Agglomération Troyenne | ODbL 1.0 | 2026-11-23 | 1,383 | 1,383 | 1,131 | 220 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 1383 |
| 39598 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-10-30 | 1,049 | 1,049 | 772 | 94 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 1049 |
| 84269 | [Réseau urbain Vitobus](https://transport.data.gouv.fr/datasets/mova-ensemble-de-loffre-de-transport-collectif) | VITRE COMMUNAUTE | Licence Ouverte 2.0 | 2026-10-23 | 558 | 558 | 163 | 67 | sunday 13.12. | 558 |
| 80467 | [Réseau urbain Forbus](https://transport.data.gouv.fr/datasets/fr-200052264-t0007-0000-1) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-11-30 | 397 | 397 | 295 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 397 |
| 82361 | [Réseau urbain Cara'bus](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-naq-car-nva-m-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 13 | 13 | 0 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 13 |
| 80736 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-11-10 | 420 | 420 | 314 | 72 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 420 |
| 79014 | [Réseau urbain Ritmo](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-ritmo-haguenau-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-11-20 | 0 | 0 | 0 | 12 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 0 |
| 82155 | [Réseau urbain Alégo](https://transport.data.gouv.fr/datasets/offre-de-transport-coban) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-09-02 | 339 | 334 | 131 | 33 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 339 |
| 82319 | [Réseau urbain Baïa](https://transport.data.gouv.fr/datasets/offre-de-transport-cobas) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 338 | 338 | 307 | 18 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 338 |
| 81461 | [Réseau interurbain BreizhGo Car](https://transport.data.gouv.fr/datasets/breizhgo-car) | Région Bretagne | Licence Ouverte 2.0 | 2026-08-28 | 305 | 322 | 69 | 19 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 305 |
| 84237 | [Réseau urbain Trans'CoVe](https://transport.data.gouv.fr/datasets/reseau-de-transport-transcove-de-la-communaute-dagglomeration-ventoux-comtat-venaissin) | Communauté d'Agglomération Ventoux Comtat Venaissin | Licence Ouverte 2.0 | 2026-09-29 | 259 | 278 | 121 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 259 |
| 81618 | [Téléphérique de la Bastille - Bulles de Grenoble](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-telepherique-de-la-bastille) | Syndicat Mixte des Mobilités de l'Aire Grenobloise | ODbL 1.0 | 2026-01-15 | 192 | 312 | 312 | 192 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 192 |
| 82367 | [Réseau urbain R'Bus](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-naq-roc-nva-m-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 312 | 312 | 236 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 312 |
| 82377 | [Réseau urbain Movima](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-naq-mdm-nva-m-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 277 | 277 | 200 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 277 |
| 82370 | [Réseau urbain Evalys](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-naq-vdg-nva-m-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 208 | 208 | 146 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 208 |
| 84032 | [Réseau urbain SMTUT](https://transport.data.gouv.fr/datasets/smtut-horaires-des-bus-de-lagglomeration-de-thiers) | Oùra | ODbL 1.0 | 2026-09-09 | 208 | 208 | 54 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 208 |
| 84135 | [Réseau urbain TRA Mobilité](https://transport.data.gouv.fr/datasets/tra-mobilite-horaires-du-reseau-dalbertville) | Oùra | ODbL 1.0 | 2026-01-22 | 184 | 182 | 72 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 184 |
| 81058 | [Réseau urbain Mobi](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-mobi-communaute-de-communes-du-pays-de-valois) | Oise Mobilité - Syndicat mixte des transports collectifs de l'Oise | Licence Ouverte 2.0 | 2026-12-17 | 164 | 164 | 0 | 0 | weekday 17.12., friday 18.12. | 164 |
| 39595 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-11-20 | 129 | 129 | 62 | 62 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 129 |
| 83202 | [Réseau urbain Hop Bus](https://transport.data.gouv.fr/datasets/hop-bus-le-reseau-100-gratuit-du-coeur-de-flandre) | Coeur de Flandre Agglo | Licence Ouverte 2.0 | 2026-12-19 | 119 | 119 | 123 | 10 | sunday 13.12. | 119 |
| 80439 | [Réseau urbain Pass'O](https://transport.data.gouv.fr/datasets/fr-200052264-t0041-0000-1) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-01-01 | 0 | 0 | 53 | 53 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 0 |
| 80447 | [Réseau urbain Isibus](https://transport.data.gouv.fr/datasets/fr-200052264-t0026-0000-1) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-11-18 | 105 | 105 | 104 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 105 |
| 83725 | [Réseau urbain Le 37](https://transport.data.gouv.fr/datasets/le-37-horaires-theoriques-du-reseau-de-transport-urbain-de-la-communaute-de-communes-entre-bievre-et-rhone) | Oùra | ODbL 1.0 | 2025-12-30 | 96 | 96 | 78 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 96 |
| 83931 | [Réseau interurbain Mobigo](https://transport.data.gouv.fr/datasets/reseau-de-transport-interurbain-mobigo-en-bourgogne-franche-comte) | Région Bourgogne-Franche-Comté | Licence Ouverte 2.0 | 2026-06-24 | 0 | 1 | 2 | 1 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 0 |
| 79865 | [Réseau urbain Tam](https://transport.data.gouv.fr/datasets/tam-horaires-theoriques-du-reseau-de-transport-urbain-sur-la-ville-damberieu-en-bugey) | Oùra | ODbL 1.0 | 2025-12-09 | 91 | 91 | 54 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 91 |
| 83277 | [Réseau urbain Riv'Connect](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-rivconnect-communaute-de-communes-rives-de-moselle) | Fluo Grand Est | Licence Ouverte 2.0 | 2026-03-31 | 80 | 80 | 17 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 80 |
| 84275 | [Réseau interurbain TOTOOM](https://transport.data.gouv.fr/datasets/lignes-totoom-1) | TOTOOM | Licence Ouverte 2.0 | 2026-11-02 | 80 | 80 | 80 | 80 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 80 |
| 82379 | [Réseau urbain TuT](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-reseaux-naq-tut-nva-m-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 77 | 77 | 48 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 77 |
| 82373 | [Réseau urbain TUB](https://transport.data.gouv.fr/datasets/offre-de-transport-ca-bergeracoise-1) | Nouvelle-Aquitaine Mobilités | ODbL 1.0 | 2026-12-18 | 65 | 65 | 65 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 65 |
| 39596 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-11-21 | 55 | 56 | 4 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 55 |
| 84187 | [Réseau urbain Sorg'en Bus](https://transport.data.gouv.fr/datasets/reseau-de-transport-sorgen-bus) | Communauté d'agglomération Les Sorgues du Comtat | ODbL 1.0 | 2026-02-18 | 51 | 51 | 48 | 8 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 51 |
| 83893 | [Réseau urbain Sud Sainte Baume](https://transport.data.gouv.fr/datasets/transport-urbain-sud-sainte-baume) | Agglomération Sud Sainte Baume | Licence Ouverte 2.0 | 2026-11-23 | 41 | 34 | 23 | 11 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 41 |
| 84186 | [Réseau urbain Mont'en Bus](https://transport.data.gouv.fr/datasets/reseau-de-transport-monten-bus) | Communauté d'agglomération Les Sorgues du Comtat | ODbL 1.0 | 2026-02-18 | 28 | 28 | 25 | 13 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 28 |
| 81481 | [Réseau interurbain BreizhGo Bateaux](https://transport.data.gouv.fr/datasets/breizhgo-bateaux) | Région Bretagne | Licence Ouverte 2.0 | 2026-11-07 | 20 | 26 | 24 | 22 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 20 |
| 39599 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | Licence Ouverte 2.0 | 2026-01-15 | 24 | 24 | 24 | 24 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 24 |
| 12608 | [Réseau urbain May'bus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-maybus-mayenne-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-01-01 | 20 | 20 | 18 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 20 |
| 81480 | [Réseau interurbain BreizhGo Bateaux](https://transport.data.gouv.fr/datasets/breizhgo-bateaux) | Région Bretagne | Licence Ouverte 2.0 | 2026-08-28 | 10 | 12 | 16 | 16 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 10 |
| 83528 | [Réseau urbain Le Bus de la Ville d’Amboise](https://transport.data.gouv.fr/datasets/ville-damboise-offre-theorique-mobilite-reseau-urbain) | JVMALIN | ODbL 1.0 | 2026-09-14 | 16 | 16 | 16 | 4 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 16 |
| 79992 | [Réseau urbain Sarlat Bus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-sarlatbus-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-04-20 | 12 | 12 | 14 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 12 |
| 83531 | [Réseau urbain TIG](https://transport.data.gouv.fr/datasets/issoudun-offre-theorique-mobilite-reseau-urbain) | JVMALIN | ODbL 1.0 | 2026-03-30 | 3 | 3 | 12 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 3 |
| 83859 | [Réseau urbain Papillon](https://transport.data.gouv.fr/datasets/donnees-du-reseau-de-bus-papillon-a-cosne-cours-sur-loire) | Communauté de Communes Cœur de Loire | Licence Ouverte 2.0 | 2026-06-29 | 12 | 12 | 12 | 6 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 12 |
| 84279 | [Réseau urbain Fil Bus](https://transport.data.gouv.fr/datasets/fil-bus-saint-maixentais) | COMMUNAUTE DE COMMUNES HAUT VAL DE SEVRE | Licence Ouverte 2.0 | 2026-07-09 | 11 | 11 | 4 | 0 | weekday 17.12., friday 18.12., saturday 12.12. | 11 |
| 8201 | [Réseau urbain Titus](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-du-reseau-titus-rosny-sous-bois-gtfs-gtfs-rt) | Zenbus | ODbL 1.0 | 2026-10-20 | 0 | 0 | 0 | 0 | weekday 17.12., friday 18.12., saturday 12.12., sunday 13.12. | 55 |
<!-- end of sources -->

### Files left out

<!-- left out: written by prep/france_pack.py -->
| File | Network | Area | Why |
|---|---|---|---|
| 11681 | [Réseau européen FlixBus et FlixTrain](https://transport.data.gouv.fr/datasets/flixbus-horaires-theoriques-du-reseau-europeen-1) | France | FlixBus: joined once for all countries, not here |
| 39592 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 39597 | [Réseaux urbains de la Métropole Aix-Marseille-Provence](https://transport.data.gouv.fr/datasets/reseaux-de-transports-en-commun-de-la-metropole-daix-marseille-provence-et-des-bouches-du-rhone) | Métropole d'Aix-Marseille-Provence | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 52605 | [Réseau européen BlaBlaCar Bus](https://transport.data.gouv.fr/datasets/blablacar-bus-horaires-theoriques-et-temps-reel-du-reseau-europeen) | France | ends before the days looked at |
| 81066 | [Réseau urbain TIC](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-tic-urbain-communaute-dagglomeration-de-la-region-de-compiegne-et-de-la-basse-automne) | CA de la Région de Compiègne et de la Basse Automne | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81146 | [Réseau interurbain TIC](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-tic-interurbain-communaute-dagglomeration-de-la-region-de-compiegne-et-de-la-basse-automne) | CA de la Région de Compiègne et de la Basse Automne | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81394 | [TAD zonal réseau Aléop - Pays de la Loire](https://transport.data.gouv.fr/datasets/transports-a-la-demande-en-pays-de-la-loire-gtfs-flex-aleop) | CA Clisson Sèvre et Maine Agglo, CA Pornic Agglo Pays de Retz, CC Châteaubriant- | demand service by zones, no timetable |
| 81413 | [TAD zonal réseau TAO Orléans](https://transport.data.gouv.fr/datasets/description-de-loffre-tad-tao-gtfs-flex-orleans-metropole) | Orléans Métropole | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81416 | [Réseau urbain Ogalo](https://transport.data.gouv.fr/datasets/lignes-arrets-et-horaires-theorique-du-reseau-de-transport-gtfs-netex-saumur-val-de-loire-agglomeration) | CA Saumur Val de Loire | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81478 | [Réseau interurbain BreizhGo Bateaux](https://transport.data.gouv.fr/datasets/breizhgo-bateaux) | CC de Belle Ile en Mer, Groix, Hœdic, Ouessant, Île-Molène, Île-d'Arz, Île-d'Hou | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81617 | [Lignes de covoiturage M covoit' Lignes+](https://transport.data.gouv.fr/datasets/horaires-theoriques-des-lignes-m-covoit-ligne-plus) | CA du Pays Voironnais, CC Le Grésivaudan, Grenoble-Alpes-Métropole | car-pool lines, no timetable service |
| 81645 | [Réseau urbain AXO](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-axo-communaute-dagglomeration-creil-sud-oise) | CA Creil Sud Oise | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81648 | [Réseau urbain PassThelle Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-pass-thelle-bus-communaute-de-communes-thelloise) | CC Thelloise | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81649 | [Réseau urbain Hoplà](https://transport.data.gouv.fr/datasets/donnees-theoriques-du-reseau-hopla-communaute-de-communes-de-la-plaine-destrees) | CC de la Plaine d'Estrées | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81650 | [Réseau interurbain et TAD zonal Corolis](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-corolis-interurbain-communaute-dagglomeration-du-beauvaisis) | CA du Beauvaisis | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81651 | [Réseau urbain Sablons Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-sablons-bus-communaute-de-communes-des-sablons) | CC des Sablons | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81652 | [Réseau urbain Le Bus](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-le-bus-communaute-de-communes-du-clermontois) | CC du Clermontois | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81772 | [Navette estivale Ramatuelle](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-navette-estivale-ramatuelle) | Ramatuelle | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81773 | [Réseau urbain Navette Saint-Tropez](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-navette-reguliere-saint-tropez) | Saint-Tropez | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81833 | [Réseau scolaire de Pas-de-Calais (62)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-62-pas-de-calais) | Pas-de-Calais | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 81858 | [Réseau saisonnier Le Rayol Canadel sur Mer](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-ligne-le-rayol-canadel-sur-mer) | Rayol-Canadel-sur-Mer | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81863 | [Réseau urbain La Croix Valmer](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-ligne-de-la-croix-valmer) | La Croix-Valmer | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81866 | [Navette estivale Grimaud](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-navette-estivale-grimaud) | Grimaud | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81867 | [Réseau saisonnier ligne Cogolin](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-ligne-cogolin) | Cogolin | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81870 | [Réseau urbain estival Cavalaire](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-cavalaire-ete) | Cavalaire-sur-Mer | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 81873 | [Réseau urbain hivernal Cavalaire](https://transport.data.gouv.fr/datasets/golfe-de-saint-tropez-donnees-mobilite-tc-cavalaire-sur-mer-hiver) | Cavalaire-sur-Mer | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 82136 | [Réseau scolaire interurbain ZOU !](https://transport.data.gouv.fr/datasets/lignes-des-reseaux-transport-zou-provence-alpes-cote-d-azur-scolaire-1-3) | Région Sud — Provence-Alpes-Côte d’Azur | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 82276 | [Réseau scolaire de l'Aisne (02)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-02-aisne) | Aisne | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 82291 | [Réseau urbain Linéotim](https://transport.data.gouv.fr/datasets/lineotim-morlaix-communaute) | CA Morlaix Communauté | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83311 | [Navette estivale îles des Glénan](https://transport.data.gouv.fr/datasets/navette-a-la-voile-pour-les-glenan) | Concarneau, Fouesnant | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83631 | [Réseau scolaire Scolaris](https://transport.data.gouv.fr/datasets/fichier-des-donnees-theoriques-du-reseau-scolaris-au-format-gtfs) | CA Pau Béarn Pyrénées | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 83739 | [Téléphérique du Mont Faron](https://transport.data.gouv.fr/datasets/telepherique-du-mont-faron-ferme-dec-jan) | Toulon | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83784 | [TAD zonal réseau TAO Orléans](https://transport.data.gouv.fr/datasets/description-de-loffre-tad-tao-gtfs-flex-orleans-metropole) | Orléans Métropole | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83870 | [Réseau urbain DIGO](https://transport.data.gouv.fr/datasets/offre-de-transport-cc-cote-landes-nature) | CC Côte Landes Nature | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83921 | [Réseau urbain et TAD zonal Libellule](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-le-libellule-communaute-du-liancourtois-la-vallee-doree) | CC du Liancourtois | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 83922 | [Réseau urbain et TAD zonal Libellule](https://transport.data.gouv.fr/datasets/donnees-theoriques-et-temps-reel-du-reseau-le-libellule-communaute-du-liancourtois-la-vallee-doree) | CC du Liancourtois | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 84068 | [Réseau urbain U Vagabondu](https://transport.data.gouv.fr/datasets/u-vagabondu) | CC Spelunca-Liamone | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 84110 | [Réseau scolaire de la Somme (80)](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-gtfs-du-reseau-routier-regional-de-transport-scolaire-80-somme-1) | Somme | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 84176 | [Navettes saisonnières Gratibus](https://transport.data.gouv.fr/datasets/noirmoutier-gratibus-gtfs-gtfs-rt) | CC de l'Ile de Noirmoutier | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 84233 | [Réseau urbain SETRAM](https://transport.data.gouv.fr/datasets/gtfs-du-reseau-des-transports-bus-et-tramway-setram-circulant-sur-le-territoire-le-mans-metropole) | CU Le Mans Métropole | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 84251 | [Réseau scolaire TEDbus](https://transport.data.gouv.fr/datasets/reseau-tedbus-lignes-scolaires-dracenie-provence-verdon-agglomeration) | CA Dracénie Provence Verdon Agglomération | lines for pupils only: whether everyone may ride is not said, so they are left out |
| 84324 | [Réseau maritime de Corse du Sud](https://transport.data.gouv.fr/datasets/gtfs-via-mare) | Corse-du-Sud | no trips on any of the days looked at (expired, not yet valid or demand services only) |
| 84347 | [CDG Express - données non définitives](https://transport.data.gouv.fr/datasets/gtfs-et-gtfs-rt-cdg-express-donnees-non-encore-definitives) | Île-de-France | no trips on any of the days looked at (expired, not yet valid or demand services only) |
<!-- end of left out -->

### Files that could not be had

<!-- missing: written by prep/france_pack.py -->
| File | Network | Area |
|---|---|---|
| 84305 | [Réseaux urbains et interurbains d'Île-de-France Mobilités (IDFM)](https://transport.data.gouv.fr/datasets/reseau-urbain-et-interurbain-dile-de-france-mobilites) | Île-de-France |
| 82308 | [Réseau maritime Bacs de Seine](https://transport.data.gouv.fr/datasets/bacs-de-seine-departement-seine-maritime) | Seine-Maritime |
| 84261 | [Navettes Aéroport de Lille](https://transport.data.gouv.fr/datasets/flibco-lille-airport-gtfs) | Métropole Européenne de Lille |
| 83282 | [Réseau urbain STAR](https://transport.data.gouv.fr/datasets/versions-des-horaires-theoriques-des-lignes-de-bus-et-de-metro-du-reseau-star-dans-les-formats-gtfs-et-netex-ainsi-que-les-urls-dacces-au-gtfs-rt-1) | Rennes Métropole |
| 82289 | [Réseau scolaire de Martinique](https://transport.data.gouv.fr/datasets/gtfs-du-transport-scolaire-en-martinique) | Martinique |
| 84121 | [Réseau urbain Transvilles](https://transport.data.gouv.fr/datasets/simouv-horaires-theoriques-format-gtfs-et-temps-reel-format-siri-transvilles-valenciennes) | CA Valenciennes Métropole, CA de la Porte du Hainaut |
| 83200 | [Réseau interurbain - Corse](https://transport.data.gouv.fr/datasets/gtfs-transport-via-strada) | Corse |
| 83882 | [Réseau interurbain des Chemins de fer Corse](https://transport.data.gouv.fr/datasets/gtfs-transport-horaires-chemins-de-fer-corse-1) | Corse |
| 81996 | [Réseau maritime Corsica Ferries](https://transport.data.gouv.fr/datasets/programme-des-rotations-corsica-ferries) | Corse |
| 83510 | [Réseau maritime Corsica Linea](https://transport.data.gouv.fr/datasets/programme-des-rotations-corsica-linea) | Corse |
| 83735 | [Réseau urbain et scolaire Sankéo](https://transport.data.gouv.fr/datasets/gtfs-sankeo) | CU Perpignan Méditerranée Métropole |
| 83734 | [Réseau urbain et scolaire Sankéo](https://transport.data.gouv.fr/datasets/gtfs-sankeo) | CU Perpignan Méditerranée Métropole |
| 82911 | [Réseau urbain Tango](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-tango-de-nimes-metropole-gtfs-gtfs-rt) | CA de Nîmes Métropole |
| 82148 | [Réseau urbain Citéa](https://transport.data.gouv.fr/datasets/ce-jeu-de-donnees-contient-la-liste-des-arrets-des-horaires-et-des-parcours-theoriques-du-reseau-de-transport-urbain-et-interurbain-de-vrm) | CA Valence Romans Agglo |
| 82880 | [Téléphérique Papang](https://transport.data.gouv.fr/datasets/citalis-telepherique-papang) | CA Intercommunale du Nord de la Réunion (CINOR) |
| 79342 | [Réseau urbain ENVIBUS](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-des-bus-du-reseau-des-transports-publics-envibus) | CA de Sophia Antipolis |
| 80676 | [Réseau urbain Alternéo](https://transport.data.gouv.fr/datasets/donnees-du-reseau-alterneo) | CA CIVIS (Communauté Intercommunale des Villes Solidaires) |
| 79831 | [Réseau urbain Cap Cotentin](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-en-temps-reel-des-bus-et-autocars-circulant-sur-le-reseau-cap-cotentin) | CA du Cotentin |
| 82995 | [Réseau urbain A Berlina](https://transport.data.gouv.fr/datasets/gtfs-transport-horaires-des-lignes-de-la-communaute-de-communes-corse-du-sud-a-berlina) | Corse-du-Sud |
| 67655 | [Réseau urbain TUB](https://transport.data.gouv.fr/datasets/gtfs-du-reseau-de-transports-publics-de-saint-brieuc-armor-agglomeration) | CA Saint-Brieuc Armor Agglomération |
| 83781 | [Réseau urbain Agglobus](https://transport.data.gouv.fr/datasets/agence-agglobus) | CA du Centre Littoral |
| 83304 | [Réseau urbain Agglobus](https://transport.data.gouv.fr/datasets/agence-agglobus) | CA du Centre Littoral |
| 75062 | [Réseau urbain Alesy](https://transport.data.gouv.fr/datasets/horaires-theoriques-des-lignes-urbaines-et-interurbaines-sur-le-reseau-alesy-gtfs) | CA Alès Agglomération, Allègre-les-Fumades, Bessèges, Bouquet, Cardet, Gagnières |
| 79544 | [Réseau urbain Eveole](https://transport.data.gouv.fr/datasets/eveole-douai-reseau-bus-du-syndicat-mixte-des-transports-du-douaisis-smtd) | CA Douaisis Agglo |
| 82093 | [Réseau urbain Möbius](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-reseau-mobius) | CA du Grand Angoulême |
| 81944 | [Réseau urbain évolitY](https://transport.data.gouv.fr/datasets/evolity-horaires-theoriques-de-transport-public) | CA Pays de Montbéliard Agglomération |
| 80587 | [Réseau Filibus](https://transport.data.gouv.fr/datasets/reseau-filibus) | CA Chartres Métropole |
| 84267 | [Réseau urbain Rubis](https://transport.data.gouv.fr/datasets/rubis-grand-bourg-mobilites-offre-de-transport-theorique-et-temps-reel) | CA du Bassin de Bourg-en-Bresse |
| 84244 | [Réseau urbain Rubis](https://transport.data.gouv.fr/datasets/rubis-grand-bourg-mobilites-offre-de-transport-theorique-et-temps-reel) | CA du Bassin de Bourg-en-Bresse |
| 80586 | [Réseau urbain Illygo](https://transport.data.gouv.fr/datasets/reseau-urbain-illygo) | CC Le Gesnois Bilurien, CC Maine Coeur de Sarthe, CC Orée de Bercé - Belinois, C |
| 81183 | [Réseau urbain CarSud](https://transport.data.gouv.fr/datasets/referentiel-topologique-reseau-carsud) | CA du Sud |
| 83774 | [Réseau urbain Estival](https://transport.data.gouv.fr/datasets/jeu-de-donnee-spl-estival-2025) | CA Intercommunale de la Réunion Est (CIREST) |
| 83134 | [Réseau urbain TLP](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-tarbes-lourdes-tlp-mobilites-gtfs) | CA Tarbes-Lourdes-Pyrénées |
| 84240 | [Réseau urbain STIBUS](https://transport.data.gouv.fr/datasets/lot-gtfs-stibus) | CA Maubeuge Val de Sambre |
| 79897 | [Réseau urbain de la zone Sud (CAESM)](https://transport.data.gouv.fr/datasets/gtfs-urbain-de-la-zone-sud) | CA de l'Espace Sud de la Martinique |
| 81193 | [Réseau urbain de la zone Sud (CAESM)](https://transport.data.gouv.fr/datasets/gtfs-urbain-de-la-zone-sud) | CA de l'Espace Sud de la Martinique |
| 80394 | [Réseau urbain de la zone Sud (CAESM)](https://transport.data.gouv.fr/datasets/gtfs-urbain-de-la-zone-sud) | CA de l'Espace Sud de la Martinique |
| 81876 | [Réseau urbain RTCA](https://transport.data.gouv.fr/datasets/reseau-rtca) | CA Carcassonne Agglo |
| 82664 | [Réseau urbain Zoom](https://transport.data.gouv.fr/datasets/reseauzoom-horaires-theoriques) | CA Le Grand Chalon |
| 80613 | [Réseau urbain Transurbain](https://transport.data.gouv.fr/datasets/transurbain-evreux-portes-de-normandie) | CA Evreux Portes de Normandie |
| 84281 | [Cars Région Loire - lignes 19 et 32](https://transport.data.gouv.fr/datasets/flux-gtfs-realtime-des-lignes-cars-region-loire-l19-et-l32-fournis-par-pysae) | CA Loire Forez Agglomération (LFA) |
| 83372 | [Réseau urbain Artis](https://transport.data.gouv.fr/datasets/reseau-de-transport-artis) | CU d'Arras |
| 81585 | [Réseau urbain du Pays de Gex](https://transport.data.gouv.fr/datasets/transports-publics-urbains-sur-le-territoire-de-la-ca-du-pays-de-gex-1) | CA du Pays de Gex |
| 79352 | [Réseau urbain Choletbus](https://transport.data.gouv.fr/datasets/horaires-theoriques-reseau-choletbus) | CA Cholet Agglomération |
| 83988 | [Réseau urbain Mouvéo](https://transport.data.gouv.fr/datasets/transports-en-commun-audomarois-1) | CA du Pays de Saint-Omer |
| 83987 | [Réseau urbain Mouvéo](https://transport.data.gouv.fr/datasets/transports-en-commun-audomarois-1) | CA du Pays de Saint-Omer |
| 79545 | [Réseau urbain Dinamo](https://transport.data.gouv.fr/datasets/reseau-urbain-dinamo) | CA Dinan Agglomération |
| 81338 | [Réseau urbain et scolaire SEMO](https://transport.data.gouv.fr/datasets/semo-val-de-reuil-louviers-seine-eure-agglo) | CA Seine-Eure |
| 79822 | [Réseau urbain et scolaire Sillages](https://transport.data.gouv.fr/datasets/lignes-regulieres-de-transports-sillages-en-pays-de-grasse-urbain-et-scolaire) | CA du Pays de Grasse |
| 79821 | [Réseau urbain et scolaire Sillages](https://transport.data.gouv.fr/datasets/lignes-regulieres-de-transports-sillages-en-pays-de-grasse-urbain-et-scolaire) | CA du Pays de Grasse |
| 80245 | [Réseau urbain Tempo Bus](https://transport.data.gouv.fr/datasets/agen-gtfs-urbain) | CA Agglomération d'Agen |
| 79374 | [Réseau urbain Optymo](https://transport.data.gouv.fr/datasets/arrets-circuits-et-horaires-du-reseau-optymo-de-belfort) | CA Grand Belfort |
| 80606 | [Réseau urbain de la zone Nord (CAP NORD)](https://transport.data.gouv.fr/datasets/gtfs-urbain-de-la-zone-nord-cap-nord) | CA du Pays Nord Martinique |
| 82178 | [Réseau scolaire Start](https://transport.data.gouv.fr/datasets/thonon-agglomeration-donnees-gtfs) | CA Thonon Agglomération |
| 83146 | [Navette estivale Andemu](https://transport.data.gouv.fr/datasets/andemu-gtfs-2025) | CA du Pays Ajaccien |
| 83836 | [Réseau urbain Muvistrada](https://transport.data.gouv.fr/datasets/information-sur-les-transports-en-commun) | CA du Pays Ajaccien |
| 83300 | [Réseau urbain Glazgo](https://transport.data.gouv.fr/datasets/reseau-urbain-glazgo) | CC Auray Quiberon Terre Atlantique |
| 82999 | [Réseau urbain MonRéZO](https://transport.data.gouv.fr/datasets/arrets-horaires-et-parcours-theoriques-du-reseau-monrezo-cucm-gtfs-1) | CU Le Creusot Montceau-les-Mines |
| 82555 | [Réseau urbain MAT](https://transport.data.gouv.fr/datasets/reseau-urbain-mat) | CA du Pays de Saint Malo Agglomération |
| 82662 | [Réseau urbain Envia](https://transport.data.gouv.fr/datasets/donnees-statiques-et-temps-reels-reseau-envia) | CA d'Arles-Crau-Camargue-Montagnette |
| 79687 | [Réseau urbain du Grand Albigeois](https://transport.data.gouv.fr/datasets/offre-de-transports-du-grand-albigeois-gtfs) | CA de l'Albigeois (C2A) |
| 81522 | [Réseau urbain du Grand Albigeois](https://transport.data.gouv.fr/datasets/offre-de-transports-du-grand-albigeois-gtfs) | CA de l'Albigeois (C2A) |
| 79728 | [Réseau urbain du Grand Albigeois](https://transport.data.gouv.fr/datasets/offre-de-transports-du-grand-albigeois-gtfs) | CA de l'Albigeois (C2A) |
| 80655 | [Réseau urbain SNgo!](https://transport.data.gouv.fr/datasets/sngo-vernon-les-andelys-seine-normandie-agglo) | CA Seine Normandie Agglomération |
| 82166 | [Réseau urbain TAC](https://transport.data.gouv.fr/datasets/donnees-tac-reseau-de-transport-de-grand-chatellerault-2025) | CA Grand Châtellerault |
| 84327 | [Réseau urbain Vitobus](https://transport.data.gouv.fr/datasets/mova-ensemble-de-loffre-de-transport-collectif) | CA Vitré Communauté |
| 84271 | [Réseau scolaire CA du Puy-en-Velay](https://transport.data.gouv.fr/datasets/fichier-gtfs-des-transports-scolaires-de-la-communaute-dagglomeration-du-puy-en-velay) | CA du Puy-en-Velay |
| 83905 | [Réseau urbain Mobilité en Velay](https://transport.data.gouv.fr/datasets/fichier-gtfs-des-transports-urbains-de-la-communaute-dagglomeration-du-puy-en-velay) | CA du Puy-en-Velay |
| 83906 | [Réseau urbain Mobilité en Velay](https://transport.data.gouv.fr/datasets/fichier-gtfs-des-transports-urbains-de-la-communaute-dagglomeration-du-puy-en-velay) | CA du Puy-en-Velay |
| 83903 | [TAD réseau Mobilité en Velay](https://transport.data.gouv.fr/datasets/fichier-gtfs-des-transports-a-la-demande-de-la-communaute-dagglomeration-du-puy-en-velay) | CA du Puy-en-Velay |
| 84120 | [Réseau urbain Transports Montalbanais](https://transport.data.gouv.fr/datasets/gtfs-de-la-societe-de-transport-urbain-du-grand-montauban-semtm) | CA Grand Montauban |
| 82154 | [Réseau urbain TUS](https://transport.data.gouv.fr/datasets/transports-urbains-soissonnais-tus) | CA GrandSoissons Agglomération, CC Retz en Valois |
| 80751 | [Réseau urbain TUC](https://transport.data.gouv.fr/datasets/donnees-gtfs-reseau-tuc-communaute-dagglomeration-de-cambrai) | CA de Cambrai |
| 84156 | [Réseau urbain TréMA](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-trema-gtfs) | CA Mâconnais Beaujolais Agglomération |
| 82704 | [Réseau urbain Pastel](https://transport.data.gouv.fr/datasets/bus-pastel-saint-quentin) | CA du Saint-Quentinois |
| 79508 | [Réseau urbain Libellus](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-libellus-gtfs) | CA de Castres Mazamet |
| 83762 | [Réseau urbain et scolaire Lila Presqu'ile](https://transport.data.gouv.fr/datasets/reseau-urbain-scolaire-lila) | CA de la Presqu'île de Guérande Atlantique (Cap Atlantique) |
| 84189 | [Réseau scolaire SLAM](https://transport.data.gouv.fr/datasets/slam-scolaire-lignes-de-transports-scolaires-gtfs-saint-lo-agglo-rentree-2026-2027) | CA Saint-Lô Agglo |
| 82196 | [Réseau urbain Le Passe Pont](https://transport.data.gouv.fr/datasets/reseau-urbain-le-passe-pont-communes-de-couffouleux-et-de-rabastens) | CA Gaillac-Graulhet |
| 83042 | [Réseau urbain UGGO](https://transport.data.gouv.fr/datasets/donnees-transport-2024) | CA du Gard Rhodanien |
| 83511 | [Réseau urbain Trans Sud](https://transport.data.gouv.fr/datasets/donnee-statistiques-transport) | CA Grand Sud Caraïbe |
| 72361 | [Réseau urbain et scolaire Guingamp-Paimpol Mobilité](https://transport.data.gouv.fr/datasets/reseau-urbain-scolaire-guingamp-paimpol-mobilite) | CA Guingamp-Paimpol Agglomération de l'Armor à l'Argoat |
| 82140 | [Réseau urbain Astrobus](https://transport.data.gouv.fr/datasets/astrobus-lisieux-normandie) | CA Lisieux Normandie |
| 81365 | [Réseau urbain Horizon](https://transport.data.gouv.fr/datasets/reseau-de-bus-urbain-horizon) | CA Châteauroux Métropole |
| 79559 | [Réseau urbain Zest](https://transport.data.gouv.fr/datasets/horaires-reseau-zest) | CA de la Riviera Française |
| 83416 | [Réseau urbain Yégo](https://transport.data.gouv.fr/datasets/reseau-yego-macs) | CC Maremne Adour Côte Sud |
| 84185 | [Navettes estivales Pornic Agglomération](https://transport.data.gouv.fr/datasets/navette-estivale-saison-2026) | CA Pornic Agglo Pays de Retz |
| 84353 | [Navettes Pornic](https://transport.data.gouv.fr/datasets/gtfs-4) | CA Pornic Agglo Pays de Retz |
| 79528 | [Réseau urbain Distribus](https://transport.data.gouv.fr/datasets/reseau-urbain-distribus) | CA Lamballe Terre et Mer |
| 82545 | [Réseau urbain Montelibus](https://transport.data.gouv.fr/datasets/horaires-montelibus) | CA Montélimar Agglomération |
| 82547 | [Réseau urbain RLV Mobilités](https://transport.data.gouv.fr/datasets/horaires-rlv-mobilites) | CA Riom Limagne et Volcans |
| 78934 | [Réseau urbain Léo](https://transport.data.gouv.fr/datasets/reseau-de-transports-en-commun-de-la-communaute-dagglomeration-de-lauxerrois) | CA de l'Auxerrois |
| 81227 | [Réseau urbain Tanéo](https://transport.data.gouv.fr/datasets/versions-des-horaires-theoriques-des-lignes-du-reseau-de-bus-au-format-gtfs) | CA de Nevers |
| 83126 | [Réseau scolaire REDON Agglomération](https://transport.data.gouv.fr/datasets/transport-scolaire-redon-agglomeration-format-gtfs) | CA Redon Agglomération |
| 83512 | [Réseau urbain RED](https://transport.data.gouv.fr/datasets/reseau-urbain-de-redon-agglomeration) | CA Redon Agglomération |
| 83315 | [Réseau urbain CA2BM](https://transport.data.gouv.fr/datasets/reseau-ca2bm-a-compter-du-1er-juin-2025) | CA des Deux Baies en Montreuillois |
| 83789 | [Réseau urbain et interurbain Trans'Agglo](https://transport.data.gouv.fr/datasets/reseau-de-transport-en-commun-trans-agglo-de-dlva) | CA Durance-Lubéron-Verdon Agglomération |
| 83291 | [Réseau urbain et interurbain Trans'Agglo](https://transport.data.gouv.fr/datasets/reseau-de-transport-en-commun-trans-agglo-de-dlva) | CA Durance-Lubéron-Verdon Agglomération |
| 84148 | [Réseau urbain TGL](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-tgl) | CA Grand Longwy Agglomération |
| 83396 | [Réseau urbain Arc-en-ciel - Périmètre Caudrésis-Catésis](https://transport.data.gouv.fr/datasets/gtfs-reseau-arc-en-ciel-secteur-nord-perimetre-caudresis-catesis) | CA du Caudrésis et du Catésis |
| 83326 | [Réseau urbain Amelys](https://transport.data.gouv.fr/datasets/offre-de-transports-urbain-du-reseau-amelys-gtfs) | CA Montargoise et Rives du Loing (AME) |
| 83962 | [Réseau urbain Via Bastia](https://transport.data.gouv.fr/datasets/via-bastia-1) | CA de Bastia |
| 84230 | [Réseau urbain et scolaire - ToPAz](https://transport.data.gouv.fr/datasets/donnees-gtfs-reseau-topaz) | CA Terre de Provence |
| 81898 | [Réseau urbain Intercom](https://transport.data.gouv.fr/datasets/horaires-du-reseau-de-bus-intercom-3) | CA du Grand Sénonais |
| 84065 | [Réseau urbain Maelis](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-reel-du-reseau-maelis-montlucon-communaute-gtfs) | CA Montluçon Communauté |
| 84114 | [Réseau urbain Maelis](https://transport.data.gouv.fr/datasets/horaires-theoriques-et-reel-du-reseau-maelis-montlucon-communaute-gtfs) | CA Montluçon Communauté |
| 84043 | [Navettes maritimes - UBA](https://transport.data.gouv.fr/datasets/uba-horaires-navettes-maritimes) | Andernos-les-Bains, Arcachon, La Teste-de-Buch, Lège-Cap-Ferret |
| 83418 | [Réseau urbain Couralin](https://transport.data.gouv.fr/datasets/reseau-couralin-grand-dax-1) | CA du Grand Dax |
| 83020 | [Réseau urbain TUNGT](https://transport.data.gouv.fr/datasets/reseau-transport-urbain-du-nord-grande-terre-1) | CA du Nord Grande Terre |
| 81643 | [Réseau urbain Cherpa](https://transport.data.gouv.fr/datasets/cherpa-horaires-lignes-regulieres) | CA Agglo Pays d'Issoire |
| 81175 | [Réseau urbain et scolaire Agglobus](https://transport.data.gouv.fr/datasets/transport-du-reseau-urbain-agglobus-et-de-transports-scolaires-gtfs) | CA Rodez Agglomération |
| 64280 | [Réseau urbain SURF](https://transport.data.gouv.fr/datasets/reseau-urbain-surf) | CA Fougères Agglomération |
| 81254 | [Réseau urbain Grandole Mobilités](https://transport.data.gouv.fr/datasets/reseau-de-transport-du-grand-dole) | CA du Grand Dole |
| 80221 | [Réseau urbain Lyneo](https://transport.data.gouv.fr/datasets/gtfs-du-reseau-lyneo) | CA Chauny Tergnier La Fère |
| 83775 | [Réseau urbain l'Bus](https://transport.data.gouv.fr/datasets/reseau-transport-urbain-de-bernay) | CC Intercom Bernay Terres de Normandie |
| 84161 | [Réseau urbain l'Bus](https://transport.data.gouv.fr/datasets/reseau-transport-urbain-de-bernay) | CC Intercom Bernay Terres de Normandie |
| 83793 | [Réseau urbain Fablio](https://transport.data.gouv.fr/datasets/gtfs-reseau-fablio-lignes-regulieres) | CA de la Région de Château-Thierry |
| 82097 | [Réseau urbain Hilagobus et Gillobus](https://transport.data.gouv.fr/datasets/transport-urbain) | CA du Pays de Saint-Gilles-Croix-de-Vie |
| 82094 | [Réseau scolaire de Flers](https://transport.data.gouv.fr/datasets/reseau-nemus) | CA Flers Agglo |
| 83782 | [Réseau urbain Nemus](https://transport.data.gouv.fr/datasets/donnees-theoriques-du-reseau-urbain-de-flers-agglo-au-format-gtfs) | CA Flers Agglo |
| 83820 | [Transport à la demande FLEXI'TUS](https://transport.data.gouv.fr/datasets/transport-a-la-demande-flexitus-1) | CA GrandSoissons Agglomération |
| 83821 | [Transport scolaire SCOL'TUS](https://transport.data.gouv.fr/datasets/transport-scolaire-scoltus) | CA GrandSoissons Agglomération |
| 83852 | [Réseau urbain Olé](https://transport.data.gouv.fr/datasets/offre-de-transport-du-reseau-ole-lunel-agglo-gtfs-gtfs-rt-netex) | CA Lunel Agglo |
| 84326 | [Réseau urbain Yolé](https://transport.data.gouv.fr/datasets/reseau-transport-urbain-yole-bus-gtfs-1) | CC Challans-Gois Communauté |
| 82660 | [Réseau urbain Côte&Bus](https://transport.data.gouv.fr/datasets/offre-de-transport-de-la-c-a-beaune-cote-sud-gtfs) | CA Beaune, Côte et Sud - Communauté Beaune-Chagny-Nolay |
| 83872 | [Réseau scolaire CoqueliGO](https://transport.data.gouv.fr/datasets/gtfs-reseau-scolaire-coqueligo-annonay-rhone-agglo) | CA Annonay Rhône Agglo |
| 83716 | [Réseau urbain CoqueliGO](https://transport.data.gouv.fr/datasets/gtfs-reseau-transport-urbain-coqueligo) | CA Annonay Rhône Agglo |
| 82904 | [TAD réseau CoqueliGO](https://transport.data.gouv.fr/datasets/gtfs-transports-a-la-demande-tad-coqueligo) | CA Annonay Rhône Agglo |
| 83891 | [Réseau urbain TMCO](https://transport.data.gouv.fr/datasets/gtfs-reseau-de-transport-tmco-3co-mayotte) | CC du Centre-Ouest |
| 81367 | [Réseau urbain TUD](https://transport.data.gouv.fr/datasets/reseau-de-transport-urbains-dignois) | CA Provence-Alpes-Agglomération |
| 83915 | [Réseau urbain TUD](https://transport.data.gouv.fr/datasets/reseau-de-transport-urbains-dignois) | CA Provence-Alpes-Agglomération |
| 84205 | [Réseau urbain - Parc d'Activités du Val Drouette](https://transport.data.gouv.fr/datasets/ligne-reguliere-du-parc-dactivites-du-val-drouette-pem) | CC des Portes Euréliennes d'Ile de France |
| 82189 | [Réseau urbain Elios](https://transport.data.gouv.fr/datasets/elios-transports-urbains-du-grand-villeneuvois) | CA du Grand Villeneuvois |
| 84232 | [Réseau urbain BAAG](https://transport.data.gouv.fr/datasets/regie-des-transports-baag-gtfs) | CA de la Baie de Somme |
| 82312 | [Réseau urbain Cosibus](https://transport.data.gouv.fr/datasets/cosibus-coutances-mer-et-bocage) | CC Coutances Mer et Bocage |
| 83578 | [Réseau urbain ARVI](https://transport.data.gouv.fr/datasets/gtfs-rentree) | CC Cluses-Arve et Montagnes |
| 80680 | [Réseau urbain DeepMob](https://transport.data.gouv.fr/datasets/deepmob-dieppe-maritime) | CA de la Région Dieppoise |
| 84357 | [Réseau scolaire Tiva](https://transport.data.gouv.fr/datasets/tiva-scolaire-secondaires-intravire-intercom-de-la-vire-au-noireau-2026-2027-1) | CC Intercom de la Vire au Noireau |
| 84358 | [Réseau scolaire Tiva](https://transport.data.gouv.fr/datasets/tiva-scolaire-secondaires-intravire-intercom-de-la-vire-au-noireau-2026-2027-1) | CC Intercom de la Vire au Noireau |
| 83846 | [Réseau urbain TIVA](https://transport.data.gouv.fr/datasets/tiva-urbain-reseau-urbain-a-vire-intercom-de-la-vire-au-noireau-2025-2026) | CC Intercom de la Vire au Noireau |
| 83770 | [TAD réseau Tiva](https://transport.data.gouv.fr/datasets/tiva-a-la-demande-service-de-transport-a-la-demande-intercom-de-la-vire-au-noireau-2025-2026) | CC Intercom de la Vire au Noireau |
| 81179 | [Réseau urbain PondiBUS](https://transport.data.gouv.fr/datasets/reseau-urbain-pondibus) | CC Pontivy Communauté |
| 82874 | [Réseau urbain Le TACO](https://transport.data.gouv.fr/datasets/le-taco-1) | CC Coeur du Var |
| 79551 | [Réseau urbain Transp’Or](https://transport.data.gouv.fr/datasets/offre-transport-en-commun-du-reseau-transpor-gtfs) | CA du Pays de l'Or |
| 84099 | [Réseau urbain Transp’Or](https://transport.data.gouv.fr/datasets/offre-transport-en-commun-du-reseau-transpor-gtfs) | CA du Pays de l'Or |
| 82721 | [Réseau urbain Néva](https://transport.data.gouv.fr/datasets/neva-granville-terre-et-mer) | CC de Granville, Terre et Mer |
| 82715 | [Réseau urbain TCVO](https://transport.data.gouv.fr/datasets/transport-en-commun-de-la-ville-dorange-ccpop-1) | CC Pays d'Orange en Provence |
| 84105 | [Transport urbain C'Bus](https://transport.data.gouv.fr/datasets/cbus-5) | CC Châteaubriant-Derval |
| 79274 | [Réseau urbain et scolaire T'CAP](https://transport.data.gouv.fr/datasets/reseau-urbain-interurbain-et-scolaire-de-la-communaute-dagglomeration-privas-centre-ardeche) | CA Privas Centre Ardèche |
| 79272 | [Réseau urbain et scolaire T'CAP](https://transport.data.gouv.fr/datasets/reseau-urbain-interurbain-et-scolaire-de-la-communaute-dagglomeration-privas-centre-ardeche) | CA Privas Centre Ardèche |
| 81342 | [Réseau urbain et scolaire T'CAP](https://transport.data.gouv.fr/datasets/reseau-urbain-interurbain-et-scolaire-de-la-communaute-dagglomeration-privas-centre-ardeche) | CA Privas Centre Ardèche |
| 84342 | [Réseau urbain EVA'D](https://transport.data.gouv.fr/datasets/donnees-du-reseau-evad-1) | CC Pays d'Evian Vallée d'Abondance |
| 83746 | [Réseau urbain EVA'D](https://transport.data.gouv.fr/datasets/donnees-du-reseau-evad-1) | CC Pays d'Evian Vallée d'Abondance |
| 84278 | [Réseau urbain Evidence](https://transport.data.gouv.fr/datasets/donnees-gtfs-du-reseau-de-transports-public-du-grand-cahors) | CA du Grand Cahors |
| 84235 | [Réseau urbain OBC](https://transport.data.gouv.fr/datasets/ligne-de-bus-obc) | CC de l'Oust à Brocéliande |
| 84245 | [Réseau urbain PLM](https://transport.data.gouv.fr/datasets/bus-plm) | CC Le Grand Charolais |
| 83756 | [Réseau urbain Compagnie d'Autobus de Monaco](https://transport.data.gouv.fr/datasets/gtfs-3) | Monaco |
| 82311 | [Réseau urbain Ficibus](https://transport.data.gouv.fr/datasets/ficibus-fecamp-caux-littoral) | CA Fécamp Caux Littoral Agglomération |
| 82554 | [Réseau urbain Le Vib'](https://transport.data.gouv.fr/datasets/reseau-urbain-le-vib) | CC Vierzon-Sologne-Berry |
| 84277 | [Navettes Nav'esapce](https://transport.data.gouv.fr/datasets/navespace) | CC Coeur de Savoie |
| 84276 | [Réseau urbain Mont'bus](https://transport.data.gouv.fr/datasets/montbus-transport-bus-montmelian) | CC Coeur de Savoie |
| 83383 | [Réseau urbain ça roule](https://transport.data.gouv.fr/datasets/arrets-lignes-regulieres-reseau-de-transport-urbain-a-autun) | CC du Grand Autunois Morvan |
| 82415 | [Réseau urbain ECLA Mobilité](https://transport.data.gouv.fr/datasets/ecla-lons-agglo-mobilites) | CA ECLA (Espace Communautaire Lons Agglomération) |
| 82315 | [Réseau urbain Argentan Bus](https://transport.data.gouv.fr/datasets/argentanbus-argentan-intercom) | CC Terres d'Argentan Interco |
| 80092 | [Réseau urbain Jybus](https://transport.data.gouv.fr/datasets/offre-de-transports-jybus-a-rumilly) | CC Rumilly Terre de Savoie |
| 82310 | [Réseau urbain Le Bus](https://transport.data.gouv.fr/datasets/le-bus-pont-audemer-val-de-risle) | CC de Pont-Audemer / Val de Risle |
| 25381 | [Réseau urbain l'agglobus](https://transport.data.gouv.fr/datasets/reseau-lagglo-bus-de-lagglo-foix-varilhes) | CA L'Agglo Foix-Varilhes |
| 81222 | [Réseau urbain moova](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-moova-communaute-dagglomeration-de-vesoul-gtfs) | CA de Vesoul |
| 81539 | [Navette de Montbrison et de Saint Just Saint Rambert](https://transport.data.gouv.fr/datasets/navettes-de-loire-forez-agglomeration) | Montbrison, Saint-Just-Saint-Rambert |
| 79151 | [Réseau urbain Brévibus](https://transport.data.gouv.fr/datasets/reseau-urbain-brevibus) | CC du Sud Estuaire |
| 83978 | [Réseau urbain Mio](https://transport.data.gouv.fr/datasets/fiches-horaires-reseau-urbain-mio-ccmillaugrandscausses) | CC de Millau Grands Causses |
| 82689 | [Réseau urbain Villéo Retzéo](https://transport.data.gouv.fr/datasets/donnees-de-mobilite) | CC Retz en Valois |
| 83981 | [Réseau maritime Transmanche Ferries](https://transport.data.gouv.fr/datasets/transmanche-ferries) | Dieppe |
| 79483 | [Réseau urbain agglo'Bus](https://transport.data.gouv.fr/datasets/agglobus) | CA du Grand Guéret |
| 83155 | [TAD ligne Arrens-Marsous - Lourdes](https://transport.data.gouv.fr/datasets/tad-arrens-marsous-lourdes) | CC Pyrénées Vallées des Gaves, Lourdes |
| 79537 | [Réseau urbain Réso](https://transport.data.gouv.fr/datasets/reseau-urbain-reso) | CC du Pays Sabolien |
| 82711 | [Réseau urbain Hobus](https://transport.data.gouv.fr/datasets/hobus-honfleur) | CC du Pays de Honfleur-Beuzeville |
| 81975 | [Réseau urbain Vikibus](https://transport.data.gouv.fr/datasets/vikibus-yvetot-normandie) | CC Yvetot Normandie |
| 81177 | [Navette estivale SNGO! Giverny Vernon - Gare SNCF](https://transport.data.gouv.fr/datasets/giverny-vernon-gare-sncf) | Giverny, Vernon |
| 82309 | [Réseau urbain MOCA](https://transport.data.gouv.fr/datasets/moca-communaute-de-communes-caux-austreberthe) | CC Caux - Austreberthe |
| 82150 | [Réseau urbain CVL Mobilité](https://transport.data.gouv.fr/datasets/reseau-cvlmobilite-plan-de-transport-theorique-ligne-a-format-gtfs) | CC Chinon, Vienne et Loire |
| 79814 | [Réseau urbain Neobus](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-neobus-communaute-de-communes-de-louest-vosgien-gtfs) | CC de l'Ouest Vosgien |
| 81455 | [Réseau urbain et interurbain Altigo](https://transport.data.gouv.fr/datasets/donnees-de-transport-en-commun-reseau-altigo-communaute-de-communes-du-brianconnais-format-gtfs) | CC du Briançonnais |
| 84055 | [Réseau urbain ARAVIS Bus](https://transport.data.gouv.fr/datasets/aravis-bus-hiver-2025-2026) | CC des Vallées de Thônes |
| 83755 | [Réseau urbain ARAVIS Bus](https://transport.data.gouv.fr/datasets/aravis-bus-hiver-2025-2026) | CC des Vallées de Thônes |
| 22408 | [Réseau urbain TUB](https://transport.data.gouv.fr/datasets/transport-urbain-du-bassin) | CC Decazeville Communauté |
| 80253 | [Réseau urbain TUB](https://transport.data.gouv.fr/datasets/transport-urbain-du-bassin) | CC Decazeville Communauté |
| 11492 | [Réseau urbain TUB](https://transport.data.gouv.fr/datasets/transport-urbain-du-bassin) | CC Decazeville Communauté |
| 84030 | [Navettes estivales Chorges - Chanteloube](https://transport.data.gouv.fr/datasets/navette-chorges-chanteloube-ete-2026-reseau-vai) | CC Serre-Ponçon |
| 83736 | [Navettes hivernales réseau Vaï](https://transport.data.gouv.fr/datasets/navettes-stations-hiver-2025-2026-reseau-vai) | CC Serre-Ponçon |
| 84175 | [Réseau urbain Vaï Embrun](https://transport.data.gouv.fr/datasets/reseau-vai-embrun) | CC Serre-Ponçon |
| 82583 | [Réseau urbain La Navette (Gaillac)](https://transport.data.gouv.fr/datasets/reseau-urbain-la-navette-commune-de-gaillac) | Gaillac |
| 83203 | [Réseau urbain estival Biscabus](https://transport.data.gouv.fr/datasets/biscabus) | Biscarrosse |
| 83258 | [Réseau urbain 3CMA](https://transport.data.gouv.fr/datasets/transport-urbain-3cma-bus) | CC Coeur de Maurienne Arvan |
| 82663 | [Réseau urbain Chamonix](https://transport.data.gouv.fr/datasets/gtfs-reseau-chamonix-mobilite) | CC de la Vallée de Chamonix-Mont-Blanc |
| 84018 | [Bacs Ecouflant/Cantenay-Epinard et Pruillé](https://transport.data.gouv.fr/datasets/bacs-de-ecouflant-cantenay-epinard-et-pruille) | Cantenay-Épinard, Longuenée-en-Anjou, Écouflant |
| 82584 | [Réseau urbain La Navette (Graulhet)](https://transport.data.gouv.fr/datasets/reseau-urbain-la-navette-commune-de-graulhet) | Graulhet |
| 83312 | [Navettes estivales réseau DIGO](https://transport.data.gouv.fr/datasets/reseau-digo-cote-landes-nature) | CC Côte Landes Nature |
| 84234 | [Réseau urbain Bastibus](https://transport.data.gouv.fr/datasets/reseau-urbain-villefranche-de-rouergue) | Villefranche-de-Rouergue |
| 82998 | [Navette estivale Corté - vallée de la Restonica](https://transport.data.gouv.fr/datasets/gtfs-transport-via-corsica-corte-a-la-vallee-de-la-restonica-ligne-c13) | CC du Centre Corse |
| 79576 | [Réseau urbain Nosbus](https://transport.data.gouv.fr/datasets/reseau-urbain-nosbus) | Nogent-le-Rotrou |
| 83189 | [Navette estivale CVL Mobilité](https://transport.data.gouv.fr/datasets/reseau-cvlmobilite-plan-de-transport-theorique-la-navette-lete-a-chinon-format-gtfs) | Chinon |
| 82604 | [Navettes saisonnières de la CC du Guillestrois et du Queyras](https://transport.data.gouv.fr/datasets/reseau-de-transports-collectifs-de-la-ccgq) | CC du Guillestrois et du Queyras |
| 83848 | [Funiculaire des Arcs](https://transport.data.gouv.fr/datasets/funiculaire-des-arcs) | Bourg-Saint-Maurice |
| 84133 | [Navettes estivales La Rosière](https://transport.data.gouv.fr/datasets/navettes-la-rosiere) | Bourg-Saint-Maurice |
| 83626 | [Navettes saisonnières Bourg-Saint-Maurice](https://transport.data.gouv.fr/datasets/navettes-bourg-saint-maurice) | Bourg-Saint-Maurice |
| 81549 | [Navettes du Giffre](https://transport.data.gouv.fr/datasets/les-navettes-du-giffre-horaires-hiver-2023-2024) | Châtillon-sur-Cluses, La Rivière-Enverse, Morillon, Samoëns, Sixt-Fer-à-Cheval,  |
| 81535 | [Réseau urbain Lislenbus](https://transport.data.gouv.fr/datasets/reseau-urbain-lislenbus-commune-de-lisle-sur-tarn) | Lisle-sur-Tarn |
| 83642 | [Navette Pontorson – Le Mont-Saint-Michel](https://transport.data.gouv.fr/datasets/navette-pontorson-le-mont-saint-michel) | Beauvoir, Le Mont-Saint-Michel, Pontorson |
| 83787 | [Navettes Skibus Vallée des Belleville](https://transport.data.gouv.fr/datasets/skibus-vallee-des-belleville) | Les Belleville |
| 84102 | [Navettes hivernales Skibus Courchevel](https://transport.data.gouv.fr/datasets/skibus-courchevel-hiver) | Courchevel |
| 84308 | [Transport par câble - Courchevel](https://transport.data.gouv.fr/datasets/transport-urbain-par-cable-courchevel-hiver-2026-2027) | Courchevel |
| 83744 | [Transport par câble hivernal Courchevel](https://transport.data.gouv.fr/datasets/transport-urbain-par-cable-hiver-2025-26) | Courchevel |
| 83989 | [Navettes hivernales des 2 Alpes](https://transport.data.gouv.fr/datasets/gtfs-les-2alpes-saison-hiver-2026-2027) | Les Deux Alpes |
| 82682 | [Navette saisonnière Méribus](https://transport.data.gouv.fr/datasets/meribus-ete) | Les Allues |
| 83994 | [Télécabine Eau d'Olle Express (Allemond - Oz)](https://transport.data.gouv.fr/datasets/telecabine-eau-dolle-express-allemond-oz) | Allemond, Oz |
| 84203 | [Navette saisonnière Col'ette](https://transport.data.gouv.fr/datasets/navette-colette-savoie-les-saisies) | Hauteluce |
<!-- end of missing -->

## Tiles, residents and paths

- Paths and coastline: OpenStreetMap, ODbL, `https://download.openstreetmap.fr/extracts/europe/france-latest.osm.pbf` (5.9 GB, checksum compared). The graph has 101 million points and was made in one piece (4.2 GB of memory). The walking tables were made in one piece too, after the walking program became faster (`walking/README.md`). No split by region was needed, so no walk is lost at a seam.
- Outline: the boundary relation is cut off at sea in this extract, so `walking/france_outline.py` builds the land from border and coastline. Monaco, Llívia and the Channel Islands are out, Corsica and 5,460 islands and islets are in: 548,095 km².
- Residents: Kontur Population, CC BY 4.0, `kontur_population_FR_20231101`. 64.8 million of the file's 68.1 million live in our tiles; the rest are overseas (3.1 million) or in cells along the land border whose centre is abroad (about 0.2 million).
- Homes on the shore: 2,617 tiles with 215,000 residents have their centre in the sea (Toulon, Marseille, Nice, Bastia and others) and are kept. `walking/france_outline.py` finds them with the nearest piece of coastline.
- Walks (published version only; "open" and "full" still have the walks from before): none over the sea and none of 18.2 hours or more, the rule of all countries (`walking/pack_own_tables.py`). 57,622 walks were too long and 4,641 crossed the sea. 859 tiles with about 7,300 residents have no walk to a stop because of the sea rule, most of them on islands without a stop in our timetables: Porquerolles, Port-Cros, Le Levant, Batz, the Gulf of Morbihan, Aix. 76 more tiles on such shores got a walk over land. The outline ends at the coast here, so `walking/france_waters.py` adds coastal waters; without it the check finds no sea at all.
- Seven bus stops on the mainland more than 500 m from a path were linked to the network (`walking/connect_stops.py`), none with trains. Small islands count with 10 nodes of path or more (`--island-component-nodes 10`): three did.
- Border strips: `border-strip-north.bin` and `border-strip-south.bin` (25 km along the land border, cut at latitude 46.5) and `border-strip-ports.bin` (25 km around 18 ports with ferries abroad or to Corsica, `france-ports.txt`); one file would have been 122 MB. `timetable.zip` is packed with bzip2, which `unzip` and Python read; `land.geojson` is rounded to about a metre. Each is read by itself; they overlap where they meet, so no walk is lost.

## Joining

**To repeat it.** Built data of Germany, Luxembourg, the Netherlands and Belgium are needed first, each with `stations.raw.bin`, `hops-<kind>.bin` and its walking graph. Put the French timetable file at `data/france/raw/timetable.zip`, then:

1. `python3 -I walking/unpack_country.py country-data/france data/france/work border-strip-north.bin` (Spain and Italy need the south strip, ferries the ports strip).
2. `JOIN_WITH="germany luxembourg netherlands belgium" ./build_country.sh france timetable joining walking ticket`. Without `JOIN_WITH` the step looks for every country France names. About 7 GB of memory; joining takes 9 minutes, walking about 15.
3. The step "timetable" builds the days from the file again and so opens the on-demand buses that `prep/invented_times.py` closed: copy the stream `hop_flags` of the delivered days into `service-day-<kind>.bin` and `.raw.bin` (the order of trips is the same) before "joining"; it is also the last column of `hops-<kind>.bin`.
4. Read the reports, then `checks/countries_lost.py` and `checks/countries_walks.py`. Six rides are lost or slower with the five countries, none of them because of France: a Trier train by 60 seconds (Mon-Thu, Friday) and the sleeper Koblenz - Wien (every kind of day).
5. The set goes to `data/france/set-paris-lyon/`; then `package_countries.py` with every country of the site. To package without it, take `additional_sets` out of `countries.json` and correct the note.

**Finished links** (23 December 2026) lie in `country-data/france/`. Against the files made for France alone these are new: the four links; the four days with the marks of the Deutschlandticket, which the links name in `built-for.json`; `tiles/footpaths.bin` with 264 more footpaths that the timetable itself names (`walking/add_timetable_walks.py`). Stations, change times, tiles and the set Paris + Lyon are the same; so are trips, stop numbers and the get-on and get-off marks of the four days (compared stream by stream). If `data/france/built/` exists, `package_countries.py` uses `data/france/` and not `country-data/france/`, except with `--on-published`.

**What France costs inside Germany.** Two rules make some German tiles slower for places around Kehl; with both undone in a test copy no tile was slower from Kehl, from Offenburg or to Berlin.
- *Strasbourg's change time:* the fast way from Kehl to Karlsruhe and Frankfurt is by Strasbourg, with 5 to 7 minutes to change (arrive 13:04, ICE 13:09). With France on, Strasbourg has the change time of a very large French station, and that change no longer counts: from Kehl up to 16.7 minutes more on the average of a weekday, to Berlin up to 3.2 minutes from 383 tiles around Kehl.
- *Tram D:* the 145 trams a day of the German file do not run; from Offenburg 160 tiles around Kehl take up to 0.2 minutes more.
- *Not explained:* to Saarbrücken 7 tiles near Rottweil are up to 0.1 minutes slower on the average of a weekday (one minute in one hour of the day). It stays with both rules undone, and with each group of replaced trains and buses put back.

**Friday to Sunday read by eye** in the four reports: the same lines as on Thursday, the largest difference of a train kept once is 16 minutes (Eurostar Paris - Dortmund on Saturday and Sunday, where the two files differ). One Eurostar on Saturday stays twice, leaving Dortmund at 6:59 and at 7:13 with the same arrival in Paris. No joined train with Luxembourg on Sunday.

**Groups.** France needs none: its trains stand in two files at most. The group of Germany, the Netherlands and Belgium is finished and the same with and without France; it lies in `country-data/groups/`, but the packaging reads it from `data/groups/`, so copy it there. `prep/link_groups.py <output> germany luxembourg netherlands belgium france` builds it again; it reads the finished links, so it comes after "ticket".

Pitfalls: a link is refused when the days changed after it was made (`built-for.json` names them; the step "ticket" changes them). Tram D stands in both files with different times, so only the CTS counts (`operators_file_counts`). TGV, Intercités and Eurostar never count for the Deutschlandticket. No group of three countries was needed. Corsica has no value from the mainland, so 1.5 % of the large tiles stay empty.

Built with `walking/unpack_country.py country-data/france data/france/work border-strip-north.bin`, then `JOIN_WITH="germany luxembourg netherlands belgium" ./build_country.sh france timetable joining walking ticket`. The Mediterranean and the ports need the other two border strips.

- **Licence of the links:** joined trips and station pairs contain French ODbL data, so `link-*` files with France are offered under ODbL 1.0 like France's own.
- **Joined on a Thursday:** ICE and TGV by Saarbrücken and Strasbourg, Eurostar to Köln, Dortmund and Amsterdam, the regional trains by Kehl, Lauterbourg, Wissembourg, Forbach, Perl, Thionville, Longwy, Tournai, Mouscron, Maubeuge and Aulnoye. The seams the check marks are route codes in place of train names, trains that turn round in Köln, and stands in Strasbourg.
- **Tram D Strasbourg - Kehl** is in both files with different timetables. Only the one of its operator CTS counts ("operators_file_counts" in `countries.json`); otherwise trams would be offered that do not run.
- **Eurostar Paris - Bruxelles** is only in the French file; the Belgian one does not have it. That file has a second train at 6:03 beside the one at 6:13, both arriving at 7:35; kept as published.
- **No through trip** where two files meet with more than two minutes between: there one changes, by the ordinary change times.
- **Deutschlandticket:** in France only the regional trains to Wissembourg and Lauterbourg (Deutschlandtarifverbund, conditions of June 2025, section 3.2: Berg (Pfalz) - Lauterbourg, Schweighofen - Wissembourg). TGV, ICE, Intercités and Eurostar never count; the French file names them by route codes such as "651A".
- **Corsica** has no value from the mainland: no file has a ferry to it.
- **Ferries to Ireland and Great Britain, trains to Switzerland, Italy and Spain** end at the stop abroad until those countries are joined.

## For the owner

1. **ODbL timetables** (SNCF and six regions): decided on 23 December 2026, they are published. What it obliges us to:
   - We name every publisher and the licence on the site; the list in this file is enough.
   - Our joined timetable and the files made from it are offered to everybody under the same licence, ODbL, and the site says where to get them.
   - If we correct a timetable or add missing lines to it, we give that correction back at the national access point. ODbL sets no date for refreshing.
2. **Paris and Lyon** under Licence Mobilités: decided on 23 December 2026, they are published as an additional set. What it obliges us to and how to undo it stands under "Additional set".
3. **Lyon (TCL):** the file of 23 December 2026 (valid to 22 April 2027, 22,041 weekday trips, 61 of them doubles) is in hand, Licence Mobilités, publisher SYTRAL Mobilités, [page](https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-transports-en-commun-lyonnais). It is published with Paris as an additional set (see there). Open: 1,552 weekday trips are school lines ("Junior Direct"); the file calls them "school and public" (type 713), but whether everyone may ride was not confirmed.
4. **Châteaubriant (C'Bus)** states no licence: ask the publisher through https://transport.data.gouv.fr/.

## Checks

**Against the published files, without the building code** (`prep/france_check.py`; two of the eight largest files on each kind of day, Paris and SNCF among them, and twelve drawn by lot):

- Packed trips compared with the text files: open 264 of 264, full 267 of 267 as published.
- Published trips looked for in the packed days: open 266 of 268, full 272 of 274. The four that were not found:
  - Cherbourg–Rosslare ferry: it is in, from the Normandy file, with other minutes.
  - One bus of Rouen line 530: that line comes from the Normandy file, whose edition differs.
  - Two trains on the Riviera, in "open" only: the Marseille file, which ranks higher, lists 112 trains in Menton on 10 January, the region's own file 129. The extra ones are lost. With the SNCF file this does not arise.
- The version with ODbL, checked the same way: 268 of 268 as published, 270 of 275 found. The five: the ferry and the bus of Rouen as above, and three Sunday buses in Haguenau. Those stand in the network's own file for 13 December; the newer Grand Est file has these lines from Thursday to Saturday only, and it ranks higher.
- Packed day files equal the uncompressed ones, all four kinds of day.
- Earliest arrival on a Thursday from 8:00, by a search of our own on the full version, against the earliest direct train in the text files of SNCF, for eleven pairs (Paris to Marseille, Lyon, Dijon, Nice, Bordeaux, Rennes, Nantes, Brest, Toulouse, Strasbourg, Lille): nine times the same, twice earlier by changing trains (Lyon 10:26 instead of 10:56, Nantes 11:19 instead of 11:54), never later.
- The packed `timetable.zip`, built again with the ordinary scripts of `prep/`: stations, change times of the files, and the two kinds of day tried (Monday–Thursday, Sunday) are the same byte for byte. Only the station sizes need the platform numbers as well.
- The nearest train station has no distance limit (10,000,000 m in `summary.json` of all three versions). About 1% of the tiles (28,169 in open, 30,575 in the other two) have none, because no walk leads to one: all of Corsica, whose trains are missing, and islands without a way on foot (Belle-Île, Yeu, Groix, Ouessant, Bréhat, Frioul). In the unpublished versions Ré and Oléron belong to them too: their bridges are marked `foot=no` on OpenStreetMap. There the bus is the way to the train.
- Every tile has at least one station in its list; 12,974 coarse tiles have neither residents nor a stop or path in them; 1,089 on open water are left out.
- Every trip of the published version comes from a file under Licence Ouverte or ODbL (counted from the finished files).

- Trips lost while loading: for the 313 files of the versions open and full, all trips running on our days were counted line by line in the text files, 1,212,627 in all. None is missing after loading and none has fewer stops.

**Not checked:**

- No comparison with an official planner: none was found that allows it without a key.
- Whether the platform numbers on the map are complete.
- Works that last all January.

## Figures

| | open | odbl (published) | full (kept back) |
|---|---|---|---|
| Stations | 60,537 | 116,340 | 138,797 |
| Tiles, coarse and fine | 2,868,203 | 2,868,203 | 2,868,203 |
| Walks from tiles to stations | 18,818,359 | 18,645,395 | 19,600,576 |

`country-data/france/` holds 305 MB: 130 MB border strips, 78 MB timetable, 70 MB tiles, 14 MB outline, 13 MB stations and days; no file is above 78 MB. The site itself needs about 83 MB of it. The walking tables took 9 minutes and 5 GB of memory, the search for water about 9 minutes.
