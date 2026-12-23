# Romania

How the data of Romania was put together, and what is missing. All addresses, licences and dates per file: `countries/sources/romania.json`; the numbers of the finished build: `country-data/romania/contents.json`. Sources read on 22 December 2026.

**State (23 December 2026):** the cleared version is finished: timetable, change times, walks, tiles, and the link between Romania and Bulgaria. It is in `country-data/romania/`. Not joined to Hungary yet, so nothing leads to Germany. Figures of the versions with uncleared files are not given in this repository.

What is clear, what waits and for whom: `countries/licence-question.md`.

**Would the map be useful?** With cleared sources only it is a railway map: every train in Romania and nothing else. Good for trips from town to town, misleading inside Bucharest and the other cities, where it shows only how far one can walk. With all sources it would add about 30 cities.

| | Cleared (in `country-data/romania/`) |
|---|---|
| Trips Monday to Thursday / Friday / Saturday / Sunday | 1,781 / 1,812 / 1,573 / 1,571 |
| of these from the railway file, with about 100 buses of the railway | all |
| Stations, of these with trains | 1,692, 1,631 |
| Residents within 1 km of a stop, straight line | 14% |
| Residents within 3 km of a railway station, straight line | 49% |

All trains of the country are cleared; the buses, trams and the metro are not.

## Build

`./build_alone.sh romania` with the downloaded files in `data/romania/raw/`. It leaves out every file whose licence is not confirmed. `VERSION=complete` takes all of them and must not be pushed. The walking paths were cut out of the Europe extract with `osmium extract -s complete_ways`: 20.0,43.4,30.3,48.5 for Romania and 22.1,41.0,29.0,44.4 for Bulgaria. Every trip id begins with the id of its source; `built/trip-sources.bin` holds the same as numbers.

## Sources

| What | Licence | Used |
|---|---|---|
| All railway companies, made from the official open timetable (data.gov.ro) by jbb.ghsq.de | OGL-ROU-1.0: free use, also commercial. Credit: "Conține informații publice în baza Licenței pentru Guvernare Deschisă v1.0". Its stop positions are ODbL, © OpenStreetMap contributors | yes; the positions only in the complete version |
| Station positions of data.gov.ro-gtfs-exporter (github.com/vasile) | MIT, © Vasile Coțovanu; the licence text has to go along | in the cleared version |
| Galați | CC BY 4.0 stated by the maker, but stops and routes are taken from OpenStreetMap (ODbL, share-alike) and times from the website of the operator, without a licence: **not cleared** | only in the complete version |
| Buzău county buses, made by a private person; many times between two stops are estimated there | MIT stated by the maker, but stops come from OpenStreetMap (ODbL) and from the Buzău city file: **not cleared** | only in the complete version |
| FlixBus | ODbL | no: handled once for all countries |
| 27 city and county files: Bucharest, Cluj, Iași, Timișoara, Brașov, Constanța, Craiova, Sibiu, Oradea, Arad, Brăila, Bistrița, Buzău, Vrancea county, Focșani, Satu Mare, Suceava, Botoșani, Zalău, Târgoviște, Tulcea, Reșița, Mediaș, Dej, Călărași, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc | none stated at the source: **not cleared** | only in the complete version |
| Ploiești | the address answers with a robot check | no |
| Galați minibuses and Danube ferry | the address blocks this kind of machine | no |

**Open question (23 December 2026), so not to be published yet:** the licence of the railway timetable was read only in the converted file (`licenses.txt`), not at the official source. data.gov.ro cannot be reached from the machine used here, and the copy of its catalogue at data.europa.eu names the publisher (S.C. Informatică Feroviară S.A.) but no licence. To settle it: open https://data.gov.ro/dataset/c4f71dbb-de39-49b2-b697-5b60a5f299a2 in a browser and read the licence line there.

The community project Transitous names CC0 for Bucharest and Vrancea and CC BY-SA 4.0 for Cluj, Iași and Sibiu. That is second-hand and was not found with the publishers.

**What depends on ODbL (share-alike):** in the complete version the positions of the railway stations, and the stops of Galați, Buzău county and Brașov. In the cleared version nothing in the timetable: all 1,702 stations have a position in the MIT file under the same official number. The two differ by 62 m in the middle; 82 stations, nearly all of them small halts, lie more than 1 km apart, the worst 6.6 km (Vișeu de Jos). Walks to such a halt will be wrong. More than 2 km apart (km): Vișeu de Jos 6.6, Dângeni Nord h. 4.8, Miheșu de Câmpie h. 4.7, Bota Sat h. 4.4, Zorile h. 3.6, Miheșu de Câmpie Sat h. 3.6, Budești Cluj h. 3.4, Plăieșu h. 3.4, Titan Sud Hm. 3.4, Ruse 3.1, Şugău h. 3.0, Depoul Buc.Triaj h. (IIIK) 2.8, Voșlăbeni Hm. 2.8, Sărmășel Gaz Metan h. 2.8, Soloneț h. 2.7, Mălăești h. 2.6, Ploiesti Est Post 1 2.5, Cazaci h. 2.5, Azomureș h. 2.4, Canton 282 h. 2.3, Sândominic h. 2.3, Semenic Hm. 2.3, Racova h. 2.2, Găești Sud h. 2.2, Vidin Patnicheska 2.2, Găneasa Olt h. 2.1, Stâlpeni Hm. 2.1, Caransebeș 2.1. The MIT set stays until the owner has decided about share-alike data. The walking paths are ODbL in every country of this project.

## Days

| | Dates |
|---|---|
| **Trains** | **7, 8, 2 and 3 January 2027**, as in the other countries, so trains to Hungary and Bulgaria can be joined |
| Timișoara, Brașov, Suceava | 14 to 17 January, because their files treat 7 January as a holiday |
| Bucharest, Iași, Galați, Buzău city, Satu Mare, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc | 17 to 20 December 2026, because their files end between 30 December and 7 January |
| All others | 7, 8, 2 and 3 January |

6 and 7 January are public holidays in Romania. Of the usual train calls at larger stations 3.0% are missing on 6 January and none on the four chosen days.

**Clock:** all files are on the German clock, one hour behind Romanian time, `timetable.zip` too. A trip that would start before midnight stands in the kind of day before (10 trains). `time_zone` in `countries.json` is Europe/Bucharest.

**Foreign stations:** Lőkösháza, Biharkeresztes, Nyírábrány and Kötegyán in Hungary and Ruse in Bulgaria. The source ends every train there or at the last Romanian station, also those that go on further abroad. The rest has to come from the neighbours' files.

**Platforms and change times:** none of the sources says which platform a train uses. The numbers for the busiest stations stand in `platform_counts` in `countries.json` (platform tracks with trains, read on 22 December 2026):

| Station | Platforms | Trains, Monday to Thursday | From | Counts as |
|---|---|---|---|---|
| București Nord | 14 | 428 | OpenStreetMap; several newspapers also say 14 | large |
| Brașov | 9 | 216 | OpenStreetMap | large |
| Ploiești Sud | 10 | 167 | Romanian Wikipedia (7 + 2 + 1 tracks) | large |
| Ploiești Vest 4, Buzău 5, Timișoara Nord 9, Cluj Napoca 8, Arad 7, Sinaia 4, Bușteni 4, Predeal 4, Craiova 7, Mizil 3 | | 80 to 136 | OpenStreetMap | small: fewer than 150 trains |
| Iași | 9 | 121 | English Wikipedia; OpenStreetMap shows about 6 | small: fewer than 150 trains |

Large begins at 8 platforms and 150 trains, the largest class at 14 and 500, which no Romanian station reaches. For the other stations with 80 to 120 trains (Buftea, Chitila, Azuga, Câmpina, Mărășești, Periș, Roșiori Nord, the airport, Pașcani, Parc Mogoșoaia, Suceava, Apahida) no clear number was found. It would change nothing, because all have fewer than 150 trains.

## Errors in the files, and what was done

- **Weekdays in the railway file are mirrored.** The weekly pattern of trains that do not run daily has Friday and Saturday, Thursday and Sunday, Monday and Wednesday interchanged, except for eight patterns that are stored correctly. Single dates on which a train does not run are stored correctly. The repair (`weekdays` in the sources file) treats the two apart: the usual week is the most frequent one within six weeks before and after; a day that differs from it is kept as stored, all others are read mirrored. Tests:
  - Against another conversion of the official data for the whole year 2025/26, 2,017 trains, every third date: 9.8% of the train-days are wrong as stored, 0.23% after the repair. The eight patterns were found with these data, so this test is not fully independent.
  - Against the days on which Astra Trans Carpatic says its 15 trains do not run (published on its own website), 22 December to 14 February: 825 of 825 train-days right. These trains run daily, so this tests the single dates, not the mirrored weeks.
  - Trains per day: 1,781, 1,812, 1,573, 1,571. As stored, Saturdays would have more trains than weekdays.
  - If the publisher repairs the file, the rule must go. Compare a Thursday with a Saturday first.
- **Train times** compared with the timetable Transferoviar Călători publishes itself: 62 of 64 trains the same at every station, two differ at some stations.
- **Rides that take up to 24 hours to the next stop** in the files made with the TransitData program (Bistrița, Craiova, Brăila, Oradea and others): one wrong value per line. Rides of an hour or more that would be slower than walking are replaced by the distance at 20 km/h; the start time is kept. In Bistrița and Craiova this touches many trips, so times there are less certain.
- Departures at two platforms of the same name count from the second one, so a few bus trips are one or two minutes shorter.
- Trips that repeat another one of the same day are left out once.

## Walks and the border to Bulgaria

- **Open water:** 1,933 tiles have no land. Rivers and lakes wider than 500 m (the Danube, the lagoons) count as sea: walks straight across them are left out, 13,819 in all. Tiles with 17,094 residents have no walk to a stop, most of them in the Danube delta; 4,300 of these, around Ostrov, walk to Silistra in Bulgaria through the link.
- **Shared stations:** Giurgiu Nord, Ruse Triaj, Golenți, Ruse and Vidin. Trains 1090, 1091, 1094 and 1095 are in both files and count once, on all four days. No ride was lost (`checks/countries_lost.py`).
- **Ruse and Vidin** stood at the goods stations, 2 km away, in the position file. They are moved to the positions of the Bulgarian file (`moved_stops`).
- **Checked:** 281 walks here, 322 in Bulgaria and 285 across the border, calculated again by a separate path search: all the same within 1.1 seconds. The joined timetable of the page is the same as a join of our own, hop by hop, on all four days. Page check passed at laptop and phone size, every hourly value from București Nord as in the native program.

## Gaps by region

- **Country buses are missing** everywhere except Vrancea county, Buzău county and the surroundings of Bistrița and Năsăud. Long-distance coaches: only FlixBus.
- **Cities without a file:** Ploiești, Pitești, Bacău, Baia Mare, Târgu Mureș, Alba Iulia, Râmnicu Vâlcea, Drobeta-Turnu Severin, Târgu Jiu, Hunedoara and Deva, Piatra Neamț, Slatina, Giurgiu, Alexandria, Slobozia, Vaslui, Sfântu Gheorghe, Miercurea Ciuc and smaller ones.
- **Satu Mare** has no weekend service in its file; whether buses run then is not known.
- **The Danube delta** has no ships except the town ferry of Tulcea.

## Not checked

- Bus times against an official planner. Trips of all sources were compared with the raw files by a separate script: first and last stop and time agree except for the repairs named above.
- The mirrored weeks of 2026/27 against the railway's own planner: it has a robot check, and the official open data could not be reached.
