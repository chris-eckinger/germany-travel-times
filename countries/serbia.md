# Serbia

How the data of Serbia was put together, and what is missing. Addresses, licences and dates per file: `countries/sources/serbia.json`; numbers of the build: `country-data/serbia/contents.json`. Sources read on 23 December 2026. All files looked at, also the unusable ones: `countries/south-east.md`.

**State:** timetable, stations and change times of Belgrade, its suburbs and Kragujevac. **No tiles and walks, on purpose:** a map of Serbia made from this would mislead. It has no trains and no coaches, and only 27% of the residents live within 1 km of one of its stops (straight line, Kontur). Belgrade as a city map would be sound.

| | Belgrade | Suburbs | Kragujevac |
|---|---|---|---|
| Trips Monday to Thursday and Friday | 29,422 | 3,955 | 1,048 |
| Saturday / Sunday | 22,645 / 20,869 | 2,397 / 2,221 | 676 / 479 |

3,383 stations after joining stops with the same name within 200 m.

## Choices

- **Days:** 14 to 17 January 2027 for all three. 7 January is Orthodox Christmas; Kragujevac then runs nothing. Belgrade's files know no holidays: they name the same trips for every weekday until 2029, so holiday service in Belgrade is not in the data.
- **Clock:** the same as in Germany, nothing moved.
- Five rides of an hour or more between neighbouring stops in the suburbs were typing errors; `prep/merge_feeds.py` mended them.
- **BG Voz**, the suburban trains of Belgrade, is on the open data portal only as departures at the first station. Times at the other stations would have had to be invented, so it is left out.

## Build

`./build_alone.sh serbia merge timetable`, with the files in `data/serbia/raw/files/`.

## Checked

144 random trips of all four kinds of day against the raw files, read without the project's code: stations and times at both ends are the same.

## To make it a country

Srbijavoz (trains), JGSP Novi Sad, and a file for 2027 from Niš. The package holds no `border-strip.bin` (32 MB that only a map needs); `./build_alone.sh serbia tiles pack` makes it. `land.geojson` leaves out Kosovo, as OpenStreetMap's outline of Serbia does.
