# Cyprus

How the data of Cyprus was put together, and what is missing. Addresses, licences and dates per file: `countries/sources/cyprus.json`; numbers of the finished build: `country-data/cyprus/contents.json`. Sources read on 23 December 2026.

**State:** complete, everything from cleared sources: timetable, stations, change times, tiles and walks.

| Trips | Monday to Thursday | Friday | Saturday | Sunday |
|---|---|---|---|---|
| Nicosia (NPT) | 2,256 | 2,270 | 1,368 | 1,123 |
| Limassol (EMEL) | 1,244 | 1,244 | 1,238 | 664 |
| Pafos (OSYPA) | 879 | 879 | 805 | 678 |
| Larnaca (LPT) | 618 | 647 | 434 | 405 |
| Famagusta district (OSEA) | 312 | 312 | 289 | 287 |
| Coaches between the cities | 290 | 290 | 211 | 215 |
| Park and ride in Nicosia | 80 | 80 | 0 | 0 |
| **Together** | **5,679** | **5,722** | **4,345** | **3,372** |

4,310 stations after joining stops with the same name within 200 m. Cyprus has no railway.

## What is missing

- **The northern part of the island.** No timetable file was found. Its places have tiles and residents, but no stops, and look unreachable except on foot. OpenStreetMap's outline covers the whole island.
- The part of the walks that leads to a train station is empty, as there is none.
- Private airport shuttles and hotel buses.

## Choices

- **Days:** 7, 8, 2 and 3 January 2027. Nicosia takes Monday to Thursday from 29 December.
- **Nicosia's village lines** changed on 26 and 28 December (lines 56, 59, 68 to 74, 80, 81, 84 to 86). The official file has the new times only up to 3 January; from 4 January on it goes back to the old ones, last read on 23 December. The days above are the ones with the new times, and they agree with the operator's notices for lines 56, 59, 70, 84, 85 and 86. **Friday** has no day with the new times: lines 56 and 59 leave up to 40 minutes off there. Take normal January days again as soon as the file has the new times in them.
- **Line 29K** (since 2 November) is only in the file of the last days of December. Its stop "KY.S.O.A." has no walking times yet, so the line passes it without calling (`stops_without_walks` in `countries/sources/cyprus.json`), until the walks are calculated again.
- **Wednesdays in Nicosia** have the Sunday timetable from 6 January on (1,162 instead of 2,244 trips). Probably the holiday of 6 January, entered for every week by mistake. The Thursday used here is not affected.
- **Clock:** one hour taken off, so that all times are German time.
- **The same bus stop in several files:** operators share about 350 stops, and each file names them again. They stay separate stations next to each other; changing between them is a walk of a few metres.
- **The British bases** Akrotiri and Dhekelia are part of the map (`more_outline_relations` in `countries.json`), because public buses run through them and about 11,000 people live there.
- **Homes on the shore:** 246 tiles with their centre in the sea are kept, as on the Norway and Sweden branches (20,000 residents). All 1,271,405 residents counted by Kontur have a tile.
- Files are replaced about every day and always reach about three months ahead. Park and ride ends on 29 January 2027 in this one.

## Impossible times, repaired on 23 December 2026

`checks/wrong_stations_live.py` found 11 pairs of stops with 0 to 4 minutes for 4 to 23 km. The places are right; the minutes sit on a short ride next to them, mostly in weekend timetables. Example: Golden Bay – Waterpark, 23 km, had 4 minutes, after 37 for the 2 km before; now 21. The targets come from other trips on the same stretch. 66 trips on the four days, 168 arrivals, at most 18 minutes, are moved (`countries/cyprus-repairs.json`, done on the finished files with `prep/repair_built.py`). No stop is left out, stations and trips keep their numbers. Two trips to Kofinou end 8 minutes later. The check now finds nothing.

## Walks chosen by line, 23 December 2026

Made with `walking/walks_by_line.sh`, default options, on the same path data as before (extract of 22 December, 1,786,732 nodes): 247,644 walks to stops instead of 183,856, 29,172 between stops instead of 15,752. 138 walks are gone where the list has nearer stops for the same days, and 888 of 18.2 hours or more, as in every country: 277 tiles in the far north-east (6,900 residents) had only those and now have none. Where a walk got longer it is by at most 7 seconds. The rule against walks over the sea is not used: Cyprus has no inhabited island, and the rule would only take the walks from about 60 tiles whose homes stand on the shore and whose centre lies in the water. Checked: 120 tiles and 120 stops by a plain search, no difference.

**Missing stops** (`walking/missing_stops.sh`, 10 rounds, added to the published walks, none taken out): 394,601 walks to stops instead of 247,644. Residents in tiles 10 minutes or more too slow, on 12 places that chose nothing: 234,000 to 4,000 for an average place, 625,000 to 57,000 for at least one.

## Build

`./build_alone.sh cyprus` with the files in `data/cyprus/raw/`. The walking paths were cut out of the Europe extract with `osmium extract -s smart`, box 31.9,34.3,34.9,35.9.

## Checked

312 random trips of all four kinds of day against the raw files, read without the project's code. In all but one, stations and times at both ends are the same; in that one the last two stops share a name and were joined, so the trip counts as arrived two minutes earlier.

Walking times: for 150 random tiles, all 668 access times within 3 km were calculated again by a plain search, without a difference. 698,000 residents (55%) have a stop within 800 m on foot. The checksums in `contents.json` were compared with the files.
