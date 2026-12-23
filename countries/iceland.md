# Iceland

State: 23 December 2026. Timetable built and checked; tiles and walks follow when the map extract is there.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable (GTFS, 15 MB, 17 Dec 2026, no key) | <https://opendata.straeto.is/data/gtfs/gtfs.zip>, described at <https://www.straeto.is/en/open-data> | ASHB's own open licence, on the same page |
| Walking paths, 21 Dec 2026 | Europe file of Geofabrik from the mirror `ftp5.gwdg.de`, cut to Iceland (no smaller file could be used) | ODbL, © OpenStreetMap contributors |
| Residents, edition 1 Nov 2023 | Kontur population | CC BY 4.0 |

**Licence of the timetable:** modelled on the British Open Government Licence. Free and without time limit; copying, passing on, changing and commercial use are allowed. **Credit:** "Based on data from ASHB", with a link to the licence. Do not suggest that ASHB endorses the site, do not mislead. The rights end by themselves if a condition is broken. Real-time data would need an application and is not used.

## What is in it

- Buses only: the capital area, Akureyri, Reykjanesbær and **the country buses** (lines 50 to 96), also those the road administration (Vegagerðin) pays for.
- **Missing, no file found:** ferries (Herjólfur to the Westman Islands, Baldur, Sæfari to Grímsey, Sævar to Hrísey), domestic flights, coaches of private companies such as the airport coaches, buses in other towns, Smyril Line's ferry from Seyðisfjörður. So the islands cannot be reached.
- There is no train. The mode "trains only" shows nothing.

## Dates

7, 8, 2 and 3 January 2027. The file is valid to 14 March 2027. 2 January has as many trips as every later Saturday, 3 January as every later Sunday.

**Lines that do not run daily:** 56 (Egilsstaðir–Akureyri) and 58 run on Monday, Wednesday and Friday, so "Monday–Thursday" (a Thursday) does not have them. Friday does.

## Clock

`add_hours: 1` puts every time on the German clock. In summer the difference is two hours. A trip that starts at 23:30 in Iceland starts at 24:30 of the same table.

## Result

| | Trips | Hops |
|---|---|---|
| Monday–Thursday | 2,664 | 74,609 |
| Friday | 2,695 | 75,169 |
| Saturday | 1,320 | 40,410 |
| Sunday | 1,146 | 34,136 |

- 804 stations. The file knows only single stop posts, so stops of the same name within 200 m were made one station.
- No change times and no platforms in the file: the ordinary values for buses apply.
- Nothing abroad, no negative ride times.

## Checks

- **Every** trip of all four kinds of day against the published file: equal. In 12 (weekday, Friday) and 6 (Saturday, Sunday) trips two neighbouring posts of one station became one stop, as intended.
- Ten lines against the timetable pages of straeto.is (1, 50, 52, 55, 56, 57, 58, 78, A1, R1), one trip each: every stop and minute equal, one hour added.
