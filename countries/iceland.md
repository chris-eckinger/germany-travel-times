# Iceland

State: 23 December 2026. Ready, standing alone. Buses only. Files: `country-data/iceland/` (7 MB).

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable (GTFS, 15 MB, 17 Dec 2026, no key) | <https://opendata.straeto.is/data/gtfs/gtfs.zip>, described at <https://www.straeto.is/en/open-data> | ASHB's own open licence, on the same page |
| Walking paths, 21 Dec 2026 | Europe file of Geofabrik from the mirror `ftp5.gwdg.de`, cut to Iceland: `country-data/iceland/osm-walking.osm.pbf` on the branch `claude/country-romania-bulgaria-greece` | ODbL, © OpenStreetMap contributors |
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

## Tiles and walks

- 157,435 coarse and 8,365 fine tiles, 375,249 residents. 2,715 tiles left out as water. Glaciers and lava fields stay.
- **Empty land:** 135,258 coarse tiles (86%) have neither residents nor a stop. Resolution 7 where all of them are empty: 48% fewer tiles in all. Not decided.
- **Walks of 18.2 hours or more are left out.** The files hold at most 65,535 seconds, and the engine took this as exactly 18.2 hours. 38,680 tiles have no stop nearer than that and now have an empty list; the engine accepts this. Without the change about 29,000 tiles would wrongly count as reachable within 24 hours from Reykjavík.
- In all, thousands of tiles in the Westfjords and the interior, and 15,179 residents, have no walk to a stop.
- **No walks over the sea.** 839 tiles (4,759 residents: the Westman Islands, Hrísey, Flatey, Grímsey) have no walk to any stop, because their ferries are missing. 19 further tiles (32 residents) got a straight line to a stop over land. How it works: `countries/README.md`.
- One stop, Breiðdalsvík - Kaupfjelagið, lay 783 m from the path network and is linked to it over land (`walking/connect_stops.py`).

## What was changed in the shared code

- `walking/make_tiles.py`: a country whose whole coast consists of closed islands no longer stops the program.
- `walking/src/lib.rs`: the search for the nearest station ends when no station is left. Before, a country without trains took hours. Norway: 8,000 random tiles give byte for byte the same tables.
- `walking/pack_own_tables.py`: leaves out the capped walks and the walks over the sea. `walking/check_tables.py`: accepts a country without trains.
- `prep/prepare_country.py`: `add_hours`; platforms follow a merged station.

## Checks

- **Every** trip of all four kinds of day against the published file: equal. In 12 (weekday, Friday) and 6 (Saturday, Sunday) trips two neighbouring posts of one station became one stop, as intended.
- Ten lines against the timetable pages of straeto.is (1, 50, 52, 55, 56, 57, 58, 78, A1, R1), one trip each: every stop and minute equal, one hour added.
- Built again from the delivered `timetable.zip`: stations and all four service days byte for byte the same.
- `check_tables.py`: no problems. Plain search: 60 tiles, 416 entries, no mismatch (tiles whose list reaches beyond 3 km are skipped there, so mostly towns were compared).
- The engine on the finished files: Mjódd to Vík, ready at 14:00 local time, 3 h 00 (bus 14:18 to 17:00, as published).
- Not checked: a journey planner, stop positions, residents of single tiles.

## Walks chosen by line, 23 December 2026

Made with `walking/walks_by_line.sh` (branch `claude/research-reader`, b704f7d) with its default limits and `--island-component-nodes 10`, on the same path network and tiles as before.

- 399,988 walks from tiles became 413,260, 2,144 footpaths 4,220; 2.24 MB became 2.28 MB.
- **Nothing lost:** every walk and footpath of the version before is still there. None has another time.
- **Independent program** (`check_against_plain_search.py`): 20 random tiles and 20 random stations, no difference. It looks 4 km around a tile, so tiles with farther lists were skipped (1,149).
- **Open water:** measured again by exact geometry, no straight piece of a walk crosses more than the rule allows (100 m; 600 m from a tile whose centre lies in the sea).

## Walks with the missing stops, 23 December 2026

Made with `walking/missing_stops.sh` (10 rounds) after `walks_by_line.sh`, on the same path network and tiles. With `WALK_OPTIONS="--island-component-nodes 10"`: a first run without it joined tiles of small islands to the mainland and was thrown away; the script now stops in that case.

- **Residents 10 minutes or more too slow** for an average place: 30,400 before the step, 13,100 after; for at least one of 12 places 247,000 and 42,000.
- 413,260 walks became 456,265, the footpaths stay; 2.28 MB became 2.38 MB.
- **Against the published version:** 12 random places, Thursday and Sunday, both directions: no tile is slower. No earlier walk is lost.
