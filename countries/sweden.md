# Sweden: what was prepared before the work moved to its own session

State: 22 December 2026. Tiles are finished, a trial timetable was built and checked, walks are **not** built. The trial timetable was made before `BRIEF.md` was complete, so it is not here; it has to be built again.

## Files

- `country-data/sweden/preparation/tiles_on_land.tar.xz`: `tiles.bin`, `population.bin`, `counts.json`, `water-tiles.json`, as `walking/leave_out_water.py` writes them. Unpack into `data/sweden/work/tiles_on_land/`.
- `country-data/sweden/preparation/land.geojson.gz`: the outline with islands, simplified to about 10 metres.
- `countries.json`, entry `sweden`; `build_country_alone.sh sweden` does the steps tiles, timetable, walking, facts.
- The walking graph is not here (0.9 GB); `extract_walk_graph` makes it in under a minute.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable GTFS Sverige 2 | <https://data.samtrafiken.se/trafiklab/gtfs-sverige-2/>, file `2026/12/sweden-20261220.zip` (50 MB, valid 17 Dec 2026 to 17 Dec 2027). Public archive, no key; it holds every edition except the newest. Described at <https://www.trafiklab.se/api/gtfs-datasets/gtfs-sverige-2/> | CC0 1.0, no credit required |
| Walking paths | <https://download.openstreetmap.fr/extracts/europe/sweden-latest.osm.pbf>, 21 Dec 2026 | ODbL, © OpenStreetMap contributors |
| Residents | Kontur population, edition 1 Nov 2023 | CC BY 4.0 |

## Dates

- 6 January is a public holiday. Thursday 7 January still lies in the school break (123,734 trips instead of about 130,300).
- 13, 15, 16 and 17 January are normal days. Trains are short only on the line Oslo–Göteborg north of Trollhättan (Ed 6 of 17; works in Norway) and in Borås on Saturday 16 (29 of 41).
- `BRIEF.md` wants trains from 7, 8, 2 and 3 January where the closure check allows it. That check was **not** run for Sweden.

## The trial timetable (13, 15, 16, 17 January)

| | Trips | Hops |
|---|---|---|
| Monday–Thursday | 130,086 | 2,774,714 |
| Friday | 133,946 | 2,859,920 |
| Saturday | 72,212 | 1,529,347 |
| Sunday | 63,584 | 1,336,944 |

- 48,069 stations, 617 with trains. 2,500 random trips of each kind of day were compared with the published `stop_times.txt` by a separate reader: all equal.
- Five connections were compared with the planner of Storstockholms Lokaltrafik for 13 January (open, no key): the same arrival once, ours 3 to 15 minutes earlier in the others. Those use real trips from the file; ours allowed shorter changes and, in one case, a bus of another operator.
- Route types are the extended ones. 1501 (taxis that run to a timetable, partly to be booked by phone) was counted as bus: 1,941 trips on a weekday.
- The trial left out trips that never touch Sweden. `BRIEF.md` wants them kept.

## Gaps

- **Ystad–Rønne (Bornholm) is not in the Swedish file.** Ystad station is, about 190 metres from the ferry terminal. The ferry has to come from the Danish file (not looked at here).
- Of the ferries abroad none was found by name (Trelleborg, Helsingborg–Helsingør, Göteborg–Frederikshavn, Åland, Finland). Destination Gotland is there.

## Tiles

- 836,490 coarse and 346,227 fine tiles, 10,612,062 residents, 5,022 residents outside the tiles; 41,244 tiles left out as water.
- 548,844 coarse tiles (66%) have neither residents nor a stop. Resolution 7 where all of them are empty would make 25% fewer tiles in all, resolution 6 14% fewer. Not decided.
- The walking program was stopped after 8 minutes without having finished (3.5 GB memory).
