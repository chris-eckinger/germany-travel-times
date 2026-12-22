# France

Mainland France and Corsica, standing alone. The joining to the neighbours is not done. Built with `build_france.sh`; settings in `france-sources.json`, prepared files in `country-data/france/`.

**Status: see "Figures" and "Not checked" at the end.** Values stay everywhere: where a bus is missing, a time is an upper limit.

## Days

7 (Monday–Thursday), 8 (Friday), 9 (Saturday) and 10 January 2027 (Sunday). School starts again on 4 January and the winter holidays begin in February [own knowledge, the official calendar was not opened]; there is no public holiday near. No kind of day covers the school holidays.

- A file without trips in that week, usually because it ends at New Year, gives the same weekday of December instead (17, 18, 12 and 13 December first). The list of sources names those dates.
- The Paris file gives Sunday 17 January: on 10 January the southern and northern branches of metro line 13 and Varenne have no trains for part of the day.
- Compared with 14–17 and 21–24 January, no station with many trains has less than 70% of its usual trains on 7, 8, 9 January (SNCF, RER and Transilien, Paris metro, Toulouse, Lille and Marseille metros), except Parc des Expositions on the RER B at the weekend, where 291 trains are the exception. Works that last all January do not show in such a comparison.
- Le Mans has 2,553 trips on Thursday 7 January and 4,437 on Friday. This is what the file says; kept.

## Sources

The [national access point](https://transport.data.gouv.fr/) lists about 560 GTFS files, address by address (`https://transport.data.gouv.fr/api/datasets`). `prep/france_download.py` takes them from the publishers' own addresses, one connection per site with a pause. Some addresses hold the publisher's public access key, so only the catalogue pages are named here.

Which of them say the same was measured, not guessed: for every operator in every file, a sample of its trips was looked for in all other files (`prep/france_overlap.py`). The regional files repeat most city files minute for minute. So the order is: SNCF, Paris region, the regional files (Grand Est, Nouvelle-Aquitaine, Aix-Marseille, Brittany, Pays de la Loire, Auvergne-Rhône-Alpes, Normandy, Centre-Val de Loire, Occitanie), then what only single files have; FlixBus last. A trip already given by a file further up is dropped. `prep/france_merge.py` explains the rules.

Left out on purpose: car-pool lines (M'Covoit, Grand Reims Covoit'), files with lines for pupils only (whether everyone may ride is not said), demand services without a timetable, overseas areas, the CDG Express (not in service, not final), copies made by third parties.

### Licences

| Licence | What it asks for |
|---|---|
| Licence Ouverte 2.0 | name the publisher and the date of the last update (both in the list below) |
| ODbL 1.0, with the [special conditions of the national access point](https://doc.transport.data.gouv.fr/le-point-d-acces-national/cadre-juridique/conditions-dutilisation-des-donnees/licence-odbl) [read] | name all publishers and the licence; share changes of the same kind (corrections, missing lines of the same network) at the national access point. Joining networks and calculating routes is not such a change. A page with the list of publishers and links is accepted as the credit. |
| Licence Mobilités (Paris region only) [read] | use in line with public mobility policy; share alike; publish the changes or the method; keep the data fresh; the notice below |

The joined timetable is offered under **ODbL 1.0**. Suggested credit on the site: "France: timetables of the publishers listed in countries/france.md, available at transport.data.gouv.fr under the Open Database Licence (ODbL) or Licence Ouverte 2.0. Contains information from *Réseaux urbains et interurbains d'Île-de-France Mobilités*, currently made available under the terms of the 'Mobility Data Licence'."

- The method asked for by Licence Mobilités is this folder's code. That a file under it may be joined with ODbL files is **not** confirmed by an official text: a decision of the owner.
- The licences in the list are those of the catalogue. Read at the source as well: SNCF (ODbL), Caen (ODbL 1.0), the coaches of Hauts-de-France (the region's geocatalogue: "Licence ODbL"), Paris region.
- The regional trains of Hauts-de-France: "Utilisation libre sous réserve de mentionner la source (a minima le nom du producteur) et la date de sa dernière mise à jour". Hardly used, since SNCF gives the same trains.

### Files used, with their trips per kind of day after removing doubles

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
