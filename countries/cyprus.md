# Cyprus

How the data of Cyprus was put together, and what is missing. Addresses, licences and dates per file: `countries/sources/cyprus.json`; numbers of the finished build: `country-data/cyprus/contents.json`. Sources read on 23 December 2026.

**State:** complete, everything from cleared sources: timetable, stations, change times, tiles and walks.

| Trips | Monday to Thursday | Friday | Saturday | Sunday |
|---|---|---|---|---|
| Nicosia (NPT) | 2,244 | 2,270 | 1,404 | 1,162 |
| Limassol (EMEL) | 1,244 | 1,244 | 1,238 | 664 |
| Pafos (OSYPA) | 879 | 879 | 805 | 678 |
| Larnaca (LPT) | 618 | 647 | 434 | 405 |
| Famagusta district (OSEA) | 312 | 312 | 289 | 287 |
| Coaches between the cities | 290 | 290 | 211 | 215 |
| Park and ride in Nicosia | 80 | 80 | 0 | 0 |
| **Together** | **5,667** | **5,722** | **4,381** | **3,411** |

4,310 stations after joining stops with the same name within 200 m. Cyprus has no railway.

## What is missing

- **The northern part of the island.** No timetable file was found. Its places have tiles and residents, but no stops, and look unreachable except on foot. OpenStreetMap's outline covers the whole island.
- The part of the walks that leads to a train station is empty, as there is none.
- Private airport shuttles and hotel buses.

## Choices

- **Days:** 7, 8, 2 and 3 January 2027. Nicosia takes Saturday and Sunday from 16 and 17 January, because it still runs its holiday timetable on the first weekend.
- **Wednesdays in Nicosia** have the Sunday timetable from 6 January on (1,162 instead of 2,244 trips). Probably the holiday of 6 January, entered for every week by mistake. The Thursday used here is not affected.
- **Clock:** one hour taken off, so that all times are German time.
- **The same bus stop in several files:** operators share about 350 stops, and each file names them again. They stay separate stations next to each other; changing between them is a walk of a few metres.
- **The British bases** Akrotiri and Dhekelia are part of the map (`more_outline_relations` in `countries.json`), because public buses run through them and about 11,000 people live there.
- **Homes on the shore:** 246 tiles with their centre in the sea are kept, as on the Norway and Sweden branches (20,000 residents). All 1,271,405 residents counted by Kontur have a tile.
- Files are replaced about every day and always reach about three months ahead. Park and ride ends on 29 January 2027 in this one.

## Build

`./build_alone.sh cyprus` with the files in `data/cyprus/raw/`. The walking paths were cut out of the Europe extract with `osmium extract -s smart`, box 31.9,34.3,34.9,35.9.

## Checked

312 random trips of all four kinds of day against the raw files, read without the project's code. In all but one, stations and times at both ends are the same; in that one the last two stops share a name and were joined, so the trip counts as arrived two minutes earlier.

Walking times: for 150 random tiles, all 668 access times within 3 km were calculated again by a plain search, without a difference. 698,000 residents (55%) have a stop within 800 m on foot. The checksums in `contents.json` were compared with the files.
