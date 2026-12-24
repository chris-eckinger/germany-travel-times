# Romania

How the data of Romania was put together, and what is missing. All addresses, licences and dates per file: `countries/sources/romania.json`; the numbers of the finished build: `country-data/romania/contents.json`. Sources read on 22 December 2026.

**State (23 December 2026):** finished from the cleared sources: the trains of six railway companies, with change times, walks and tiles, in `country-data/romania/`. It stands alone for now. A link to Germany is possible without Hungary: Germany's file has coaches to bus stations in 29 Romanian towns on all four kinds of day, most of them within walking distance of a railway station (Bucharest's, Militari, is not near the main station). By train the way leads through Hungary, which is not joined yet. The link to Bulgaria waits until Bulgaria is cleared. No figures from files that are not cleared are given here.

What is clear, what waits and for whom: `countries/licence-question.md`.

**Would the map be useful?** With cleared sources only it is a railway map: nearly every train in Romania and nothing else. Good for trips from town to town, misleading inside Bucharest and the other cities, where it shows only how far one can walk. With all sources it would add about 30 cities.

| | In `country-data/romania/` |
|---|---|
| Trips Monday to Thursday / Friday / Saturday / Sunday, with about 100 buses of the railway | 1,796 / 1,803 / 1,551 / 1,562 |
| Stations, of these with trains | 1,692, 1,631 |
| Residents within 1 km of a stop, straight line | 14% |
| Residents within 3 km of a railway station, straight line | 49% |

**Missing trains: Ferotrafic-TFI**, București to Constanța, Iași, Ungheni and Suceava, Brașov to Constanța and Ploiești. The page of its dataset names no licence. No station is lost, but some trips are slower on the map than in reality. The question is in `countries/licence-question.md`; after an OK take the company out of `companies_not_cleared` in the sources file and build again.

## Build

`./build_alone.sh romania` with the downloaded files in `data/romania/raw/`. It leaves out every file and company whose licence is not confirmed. After the step "walking", run `walking/missing_stops.sh` (branch `claude/research-reader`, 10 rounds) on `work/walk/own`, then `pack_own_tables.py` and `add_timetable_walks.py` again as in that step, then the step "pack". `VERSION=complete` takes all of them and must not be pushed. The walking paths were cut out of the Europe extract with `osmium extract -s complete_ways`: 20.0,43.4,30.3,48.5 for Romania and 22.1,41.0,29.0,44.4 for Bulgaria. Every trip id begins with the id of its source; `built/trip-sources.bin` holds the same as numbers.

## Sources

| What | Licence | Used |
|---|---|---|
| Six of the seven railway companies, made from the official open timetable (data.gov.ro) by jbb.ghsq.de | OGL-ROU-1.0: free use, also commercial. Credit: "Conține informații publice în baza Licenței pentru Guvernare Deschisă v1.0". Its stop positions are ODbL, © OpenStreetMap contributors | yes; the positions only in the complete version |
| Station positions of data.gov.ro-gtfs-exporter (github.com/vasile) | MIT, © Vasile Coțovanu; the licence text has to go along | in the cleared version |
| Galați | CC BY 4.0 stated by the maker, but stops and routes are taken from OpenStreetMap (ODbL, share-alike) and times from the website of the operator, without a licence: **not cleared** | only in the complete version |
| Buzău county buses, made by a private person; many times between two stops are estimated there | MIT stated by the maker, but stops come from OpenStreetMap (ODbL) and from the Buzău city file: **not cleared** | only in the complete version |
| FlixBus | ODbL | no: handled once for all countries |
| 27 city and county files: Bucharest, Cluj, Iași, Timișoara, Brașov, Constanța, Craiova, Sibiu, Oradea, Arad, Brăila, Bistrița, Buzău, Vrancea county, Focșani, Satu Mare, Suceava, Botoșani, Zalău, Târgoviște, Tulcea, Reșița, Mediaș, Dej, Călărași, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc | none stated at the source: **not cleared** | only in the complete version |
| Ploiești | the address answers with a robot check | no |
| Galați minibuses and Danube ferry | the address blocks this kind of machine | no |

**Licence of the trains, read at the source on 23 December 2026:** each company has its own dataset of S.C. Informatică Feroviară S.A. on data.gov.ro. These name OGL-ROU-1.0:

| Company | Dataset |
|---|---|
| CFR Călători | https://data.gov.ro/dataset/c4f71dbb-de39-49b2-b697-5b60a5f299a2 |
| Regio Călători | https://data.gov.ro/dataset/1da1018d-df38-4b5f-9667-88e4521abfb3 |
| Transferoviar Călători | https://data.gov.ro/dataset/9d4adc7b-d407-46c2-9003-5aa87cd16fb7 |
| InterRegional Călători | https://data.gov.ro/dataset/b4e2ce0b-6935-44b1-8e9d-f3999123358a |
| Astra Trans Carpatic | https://data.gov.ro/dataset/1d057a43-3eaa-4fed-a349-4106f3ad0e49 |
| Softrans | https://data.gov.ro/dataset/e4ba7432-2904-4cc4-9588-2afbf021756e |

Ferotrafic-TFI (https://data.gov.ro/dataset/019ecd94-b7ce-46e5-a003-7e4db3180147) names none: **not cleared**, left out. The licence also asks: no hint of an official status, no distortion of the data.

The community project Transitous names CC0 for Bucharest and Vrancea and CC BY-SA 4.0 for Cluj, Iași and Sibiu. That is second-hand and was not found with the publishers.

**What depends on ODbL (share-alike):** in the complete version the positions of the railway stations, and the stops of Galați, Buzău county and Brașov. In the cleared version nothing in the timetable: every station has a position in the MIT file under the same official number. Some small halts stand more than 1 km from the OpenStreetMap position, so walks to them will be wrong. The MIT set stays until the owner has decided about share-alike data. The walking paths are ODbL in every country of this project.

## Days

| | Dates |
|---|---|
| **Trains** | **14, 15, 16 and 17 January 2027**, see below. The map files still name 7, 8, 2 and 3 January, as for every country. When Bulgaria or Hungary is joined, check that the trains across the border still pair up |
| Timișoara, Brașov, Suceava | 14 to 17 January, because their files treat 7 January as a holiday |
| Bucharest, Iași, Galați, Buzău city, Satu Mare, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc | 17 to 20 December 2026, because their files end between 30 December and 7 January |
| All others | 7, 8, 2 and 3 January |

**Trains: 14 to 17 January since 24 December 2026.** 1, 2, 6 and 7 January are public holidays in Romania. Before, the trains were taken from 7, 8, 2 and 3 January, and some that do not run on holidays were missing. The number of trains stays almost the same in the four weeks after 14 January, so these are ordinary days.

**Clock:** all files are on the German clock, one hour behind Romanian time, `timetable.zip` too. A trip that would start before midnight stands in the kind of day before. `time_zone` in `countries.json` is Europe/Bucharest.

**Foreign stations:** Lőkösháza, Biharkeresztes, Nyírábrány and Kötegyán in Hungary and Ruse in Bulgaria. The source ends every train there or at the last Romanian station, also those that go on further abroad. The rest has to come from the neighbours' files.

**Platforms and change times:** none of the sources says which platform a train uses. The numbers for the busiest stations stand in `platform_counts` in `countries.json` (platform tracks with trains, read on 22 December 2026):

| Station | Platforms | From | Counts as |
|---|---|---|---|
| București Nord | 14 | OpenStreetMap; several newspapers also say 14 | large |
| Brașov | 9 | OpenStreetMap | large |
| Ploiești Sud | 10 | Romanian Wikipedia (7 + 2 + 1 tracks) | large |
| Ploiești Vest 4, Buzău 5, Timișoara Nord 9, Cluj Napoca 8, Arad 7, Sinaia 4, Bușteni 4, Predeal 4, Craiova 7, Mizil 3 | | OpenStreetMap | small: too few trains |
| Iași | 9 | English Wikipedia; OpenStreetMap shows about 6 | small: too few trains |

Large begins at 8 platforms and 150 trains, the largest class at 14 and 500, which no Romanian station reaches. For the next stations by number of trains (Buftea, Chitila, Azuga, Câmpina, Mărășești, Periș, Roșiori Nord, the airport, Pașcani, Parc Mogoșoaia, Suceava, Apahida) no clear number was found. It would change nothing, because all have fewer than 150 trains.

## Errors in the files, and what was done

- **Weekdays in the railway file stand two days early.** The weekly pattern of trains that do not run daily has Monday's value on Saturday, Tuesday's on Sunday and so on, except for nine patterns that are stored correctly. Single dates on which a train does not run are stored correctly. The repair (`weekdays` in the sources file) treats the two apart: the usual week is the most frequent one within six weeks before and after; a day that differs from it is kept as stored, all others are read two days earlier.
  - **Corrected on 24 December 2026.** Until then the repair mirrored the week, which is the same for trains from Monday to Friday, but exchanged Saturday and Sunday for the others; found by the independent tests. The cause: the rule had been made with another conversion of the official data (data.gov.ro-gtfs-exporter), which reads the days of the week from the wrong end and so has Saturday and Sunday exchanged itself.
  - Test against the printed timetable book 2026/27, only trains with a plain list of weekdays in the notes: 148 of 152 train-days right (before 105). The other four belong to the trains 6442, 9119 and 18756, whose days in the file are unlike the book with any rule.
  - The book also confirms patterns stored correctly (trains 4076, 4537, 5731, 9171, 18262). Most trains with these patterns have no usable note in it.
  - The independent tests compared it with the book once more (24 December 2026): of 71 trains with a usable list of weekdays, 60 have the days of the book on all four kinds of day. Known to be unlike the book, and left as the file has them:
    - 4538 (Războieni 21:11 to Târgu Mureș): Saturday and Sunday here, Friday and Saturday in the book, like its outward train 4537. No rule gives the days of the book.
    - 1781, 6442, 9119 and 18756: the file has other days than the book.
    - 2010, 2092, 11196 and 11198: daily in the file, not in the book (2092 unsure).
    - 2447 and 9479, late in the evening: perhaps one day off, because the book names nights ("5/6"). Unsure; for 10073 the days are right.
  - Changed by the correction: the days of 141 trips. Stations, walks and tiles stayed the same.
  - If the publisher repairs the file, the rule must go. Compare a Thursday with a Saturday first.
- **Train times** compared with the timetable Transferoviar Călători publishes itself: nearly all trains the same at every station.
- **Rides that take up to 24 hours to the next stop** in the files made with the TransitData program (Bistrița, Craiova, Brăila, Oradea and others): one wrong value per line. Rides of an hour or more that would be slower than walking are replaced by the distance at 20 km/h; the start time is kept. In Bistrița and Craiova this touches many trips, so times there are less certain.
- Departures at two platforms of the same name count from the second one, so a few bus trips are one or two minutes shorter.
- Trips that repeat another one of the same day are left out once.

## Walks and the border to Bulgaria

- **Open water:** rivers and lakes wider than 500 m (the Danube, the lagoons) count as sea: walks straight across them are left out. Some tiles, most of them in the Danube delta, have no walk to a stop; those around Ostrov walk to Silistra in Bulgaria through the link.
- **Shared stations:** Giurgiu Nord, Ruse Triaj, Golenți, Ruse and Vidin. Trains 1090, 1091, 1094 and 1095 are in both files and count once, on all four days. No ride was lost (`checks/countries_lost.py`).
- **Ruse and Vidin** stood at the goods stations, 2 km away, in the position file. They are moved to the positions of the Bulgarian file (`moved_stops`).
- **Checked:** a sample of walks here, in Bulgaria and across the border, calculated again by a separate path search: all the same. The joined timetable of the page is the same as a join of our own, hop by hop, on all four days. Page check passed at laptop and phone size, also for the version without Ferotrafic, every hourly value from București Nord as in the native program.

## Gaps by region

- **Country buses are missing** everywhere except Vrancea county, Buzău county and the surroundings of Bistrița and Năsăud. Long-distance coaches: only FlixBus.
- **Cities without a file:** Ploiești, Pitești, Bacău, Baia Mare, Târgu Mureș, Alba Iulia, Râmnicu Vâlcea, Drobeta-Turnu Severin, Târgu Jiu, Hunedoara and Deva, Piatra Neamț, Slatina, Giurgiu, Alexandria, Slobozia, Vaslui, Sfântu Gheorghe, Miercurea Ciuc and smaller ones.
- **Satu Mare** has no weekend service in its file; whether buses run then is not known.
- **The Danube delta** has no ships except the town ferry of Tulcea.

## Not checked

- Bus times against an official planner. Trips of all sources were compared with the raw files by a separate script: first and last stop and time agree except for the repairs named above.
- The weekdays of trains without a plain list of days in the book, for example those of Astra Trans Carpatic and Softrans, whose trains run daily in the file: the planner of the railway has a robot check.
